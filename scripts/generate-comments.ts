import OpenAI from 'openai'
import { z } from 'zod'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY environment variable is required')
}

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

// Structured output schema for comments
const CommentSchema = z.object({
  comments: z.array(
    z.object({
      text: z.string().min(1).max(5000),
    })
  ),
})

type CommentInput = z.infer<typeof CommentSchema>['comments'][0]

// Get override header for authentication
function getOverrideHeader(): string {
  const overrideSecret = process.env.OVERRIDE_HEADER_SECRET
  if (!overrideSecret) {
    throw new Error('OVERRIDE_HEADER_SECRET environment variable is required')
  }
  return overrideSecret
}

// Fetch all posts to randomly select from
async function fetchAllPosts(): Promise<Array<{ id: string; title: string }>> {
  const posts: Array<{ id: string; title: string }> = []
  let cursor: string | null = null

  do {
    const url: string = cursor
      ? `${BASE_URL}/api/posts?limit=100&cursor=${encodeURIComponent(cursor)}`
      : `${BASE_URL}/api/posts?limit=100`

    const response: Response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to fetch posts: ${response.statusText}`)
    }

    const data: { data: Array<{ id: string; title: string }>; nextCursor: string | null } = await response.json()
    posts.push(...data.data.map((post) => ({ id: post.id, title: post.title })))
    cursor = data.nextCursor
  } while (cursor)

  return posts
}

// Create a comment via API
async function createComment(
  postId: string,
  comment: CommentInput,
  overrideHeader: string,
  parentId?: string
): Promise<void> {
  const response = await fetch(`${BASE_URL}/api/posts/${postId}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-override-header': overrideHeader,
    },
    body: JSON.stringify({
      text: comment.text,
      parentId: parentId,
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create comment: ${error}`)
  }
}

// Generate a batch of comments using OpenAI structured outputs
async function generateCommentBatch(
  batchSize: number,
  batchNumber: number,
  totalBatches: number,
  postTitles: string[],
  onProgress?: (elapsed: number) => void
): Promise<CommentInput[]> {
  const progressPercent = ((batchNumber / totalBatches) * 100).toFixed(1)
  console.log(`\n[${progressPercent}%] Starting batch ${batchNumber}/${totalBatches} (${batchSize} comments)...`)
  
  // Show progress updates every 5 seconds during generation
  const startTime = Date.now()
  const progressInterval = setInterval(() => {
    if (onProgress) {
      const elapsed = (Date.now() - startTime) / 1000
      onProgress(elapsed)
    }
  }, 5000)

  const sampleTitles = postTitles.slice(0, 10).join('\n- ')

  const completion = await openai.chat.completions.create({
    model: 'gpt-4.1-mini',
    messages: [
      {
        role: 'system',
        content: `You are a helpful assistant that generates realistic Hacker News-style comments. Generate exactly ${batchSize} diverse comments that could be responses to various posts. Comments should be:
- Thoughtful and engaging
- Varied in length (some short, some longer)
- Technical when appropriate
- Conversational and natural
- Relevant to tech, startups, programming, etc.

Sample post titles for context:
- ${sampleTitles}

Return ONLY valid JSON matching this schema:
{
  "comments": [
    {
      "text": "string (1-5000 characters)"
    }
  ]
}`,
      },
      {
        role: 'user',
        content: `Generate exactly ${batchSize} diverse Hacker News-style comments. Make them realistic and varied. Return ONLY valid JSON.`,
      },
    ],
    response_format: { type: 'json_object' },
  })

  clearInterval(progressInterval)
  const message = completion.choices[0].message
  if (!message.content) {
    throw new Error('Failed to get content from OpenAI response')
  }

  try {
    const parsed = CommentSchema.parse(JSON.parse(message.content))
    return parsed.comments
  } catch (error) {
    throw new Error(`Failed to parse structured output from OpenAI: ${error}`)
  }
}

// Randomly select a post ID
function getRandomPostId(posts: Array<{ id: string }>): string {
  return posts[Math.floor(Math.random() * posts.length)].id
}

// Main function
async function main() {
  const COMMENT_COUNT = 300
  const BATCH_SIZE = 50 // Generate 50 comments at a time

  try {
    console.log('Setting up authentication...')
    const overrideHeader = getOverrideHeader()
    console.log('Authentication configured')

    console.log('Fetching all posts...')
    const posts = await fetchAllPosts()
    console.log(`Found ${posts.length} posts`)

    if (posts.length === 0) {
      throw new Error('No posts found. Please generate posts first.')
    }

    const postTitles = posts.map((p) => p.title)
    const totalBatches = Math.ceil(COMMENT_COUNT / BATCH_SIZE)
    let successCount = 0
    let errorCount = 0
    let totalGenerated = 0

    console.log(`\n🚀 Starting generation: ${COMMENT_COUNT} comments in ${totalBatches} batches of ${BATCH_SIZE}`)
    console.log(`⏱️  Estimated time: ~${Math.ceil((totalBatches * 35) / 60)} minutes\n`)

    const overallStart = Date.now()

    for (let batchNum = 1; batchNum <= totalBatches; batchNum++) {
      const remaining = COMMENT_COUNT - totalGenerated
      const currentBatchSize = Math.min(BATCH_SIZE, remaining)
      const overallProgress = ((totalGenerated / COMMENT_COUNT) * 100).toFixed(1)

      try {
        // Generate batch (takes 30-40 seconds)
        const startGen = Date.now()
        
        const comments = await generateCommentBatch(currentBatchSize, batchNum, totalBatches, postTitles, (elapsed) => {
          const elapsedSeconds = Math.floor(elapsed)
          process.stdout.write(`\r⏳ Generating batch ${batchNum}/${totalBatches}... (${elapsedSeconds}s elapsed)`)
        })
        
        const genTime = ((Date.now() - startGen) / 1000).toFixed(1)
        process.stdout.write('\r') // Clear progress line
        console.log(`✅ Generated ${comments.length} comments in batch ${batchNum} (${genTime}s)`)

        // Insert comments in smaller parallel batches to avoid overwhelming the server
        process.stdout.write(`📤 Inserting ${comments.length} comments... `)
        const startInsert = Date.now()
        const INSERT_BATCH_SIZE = 10 // Insert 10 at a time
        const insertResults: PromiseSettledResult<void>[] = []

        for (let i = 0; i < comments.length; i += INSERT_BATCH_SIZE) {
          const chunk = comments.slice(i, i + INSERT_BATCH_SIZE)
          const chunkResults = await Promise.allSettled(
            chunk.map((comment) => {
              const randomPostId = getRandomPostId(posts)
              return createComment(randomPostId, comment, overrideHeader)
            })
          )
          insertResults.push(...chunkResults)
          
          // Small delay between chunks to avoid overwhelming the server
          if (i + INSERT_BATCH_SIZE < comments.length) {
            await new Promise((resolve) => setTimeout(resolve, 100))
          }
        }

        const insertTime = ((Date.now() - startInsert) / 1000).toFixed(1)
        const batchSuccesses = insertResults.filter((r) => r.status === 'fulfilled').length
        const batchErrors = insertResults.filter((r) => r.status === 'rejected').length

        successCount += batchSuccesses
        errorCount += batchErrors
        totalGenerated += comments.length

        const overallElapsed = ((Date.now() - overallStart) / 1000 / 60).toFixed(1)
        const avgTimePerBatch = (Date.now() - overallStart) / batchNum / 1000
        const remainingBatches = totalBatches - batchNum
        const estimatedRemaining = (remainingBatches * avgTimePerBatch / 60).toFixed(1)

        if (batchErrors > 0) {
          console.log(`⚠️  ${batchErrors} errors`)
          // Show first few errors as examples
          const errorExamples = insertResults
            .map((result, idx) => ({ result, idx }))
            .filter(({ result }) => result.status === 'rejected')
            .slice(0, 3)
          
          if (errorExamples.length > 0) {
            console.error(`   Sample errors:`)
            errorExamples.forEach(({ result, idx }) => {
              const errorMsg = result.status === 'rejected' 
                ? (result.reason instanceof Error ? result.reason.message : String(result.reason))
                : ''
              console.error(`     Comment ${idx + 1}: ${errorMsg}`)
            })
            if (batchErrors > 3) {
              console.error(`     ... and ${batchErrors - 3} more`)
            }
          }
        } else {
          console.log(`✓ Done (${insertTime}s)`)
        }

        console.log(`📊 Batch ${batchNum}/${totalBatches} complete: ${batchSuccesses} created, ${batchErrors} errors`)
        console.log(`📈 Overall: ${totalGenerated}/${COMMENT_COUNT} comments (${overallProgress}%) | Elapsed: ${overallElapsed}m | ETA: ~${estimatedRemaining}m`)

        // Small delay between batches to avoid rate limiting
        if (batchNum < totalBatches) {
          await new Promise((resolve) => setTimeout(resolve, 1000))
        }
      } catch (error) {
        errorCount += currentBatchSize
        console.error(`Error generating batch ${batchNum}:`, error)
      }
    }

    const totalTime = ((Date.now() - overallStart) / 1000 / 60).toFixed(1)
    console.log(`\n${'='.repeat(60)}`)
    console.log(`✅ Generation Complete!`)
    console.log(`${'='.repeat(60)}`)
    console.log(`📊 Total comments: ${successCount}/${COMMENT_COUNT} created`)
    console.log(`❌ Errors: ${errorCount} comments`)
    console.log(`⏱️  Total time: ${totalTime} minutes`)
    console.log(`⚡ Average: ${(successCount / parseFloat(totalTime)).toFixed(1)} comments/minute`)
    console.log(`${'='.repeat(60)}\n`)
  } catch (error) {
    console.error('Fatal error:', error)
    process.exit(1)
  }
}

main()

