import OpenAI from 'openai'
import { z } from 'zod'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY environment variable is required')
}

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

// Structured output schema for posts
const PostSchema = z.object({
  posts: z.array(
    z.object({
      type: z.enum(['story', 'ask', 'show', 'job']),
      title: z.string().min(1).max(200),
      url: z.string().url().optional(),
      text: z.string().optional(),
    })
  ),
})

type PostInput = z.infer<typeof PostSchema>['posts'][0]

// Get override header for authentication
function getOverrideHeader(): string {
  const overrideSecret = process.env.OVERRIDE_HEADER_SECRET
  if (!overrideSecret) {
    throw new Error('OVERRIDE_HEADER_SECRET environment variable is required')
  }
  return overrideSecret
}

// Create a post via API
async function createPost(post: PostInput, overrideHeader: string): Promise<void> {
  // Validate post based on type
  if (post.type === 'story' && !post.url) {
    throw new Error('Story posts require a URL')
  }
  if ((post.type === 'ask' || post.type === 'show') && !post.text) {
    throw new Error(`${post.type} posts require text`)
  }

  const response = await fetch(`${BASE_URL}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-override-header': overrideHeader,
    },
    body: JSON.stringify({
      type: post.type,
      title: post.title,
      url: post.url,
      text: post.text,
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create post: ${error}`)
  }
}

// Generate a batch of posts using OpenAI structured outputs
async function generatePostBatch(
  batchSize: number,
  batchNumber: number,
  totalBatches: number,
  onProgress?: (elapsed: number) => void
): Promise<PostInput[]> {
  const progressPercent = ((batchNumber / totalBatches) * 100).toFixed(1)
  console.log(`\n[${progressPercent}%] Starting batch ${batchNumber}/${totalBatches} (${batchSize} posts)...`)
  
  // Show progress updates every 5 seconds during generation
  const startTime = Date.now()
  const progressInterval = setInterval(() => {
    if (onProgress) {
      const elapsed = (Date.now() - startTime) / 1000
      onProgress(elapsed)
    }
  }, 5000)

  const completion = await openai.chat.completions.create({
    model: 'gpt-4.1-mini',
    messages: [
      {
        role: 'system',
        content: `You are a helpful assistant that generates realistic Hacker News-style posts. Generate exactly ${batchSize} diverse posts including:
- Story posts (with URLs to interesting articles, projects, or websites)
- Ask HN posts (questions for the community)
- Show HN posts (showcasing projects or demos)
- Job posts (job listings)

Make sure each post type has appropriate fields:
- Story posts MUST have a URL
- Ask/Show posts MUST have text content
- All posts need compelling titles

Return ONLY valid JSON matching this schema:
{
  "posts": [
    {
      "type": "story|ask|show|job",
      "title": "string",
      "url": "string (optional, required for story)",
      "text": "string (optional, required for ask/show)"
    }
  ]
}`,
      },
      {
        role: 'user',
        content: `Generate exactly ${batchSize} diverse Hacker News posts. Mix of story, ask, show, and job types. Return ONLY valid JSON.`,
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
    const parsed = PostSchema.parse(JSON.parse(message.content))
    return parsed.posts
  } catch (error) {
    throw new Error(`Failed to parse structured output from OpenAI: ${error}`)
  }
}

// Main function
async function main() {
  const POST_COUNT = 500
  const BATCH_SIZE = 50 // Generate 50 posts at a time

  try {
    console.log('Setting up authentication...')
    const overrideHeader = getOverrideHeader()
    console.log('Authentication configured')

    const totalBatches = Math.ceil(POST_COUNT / BATCH_SIZE)
    let successCount = 0
    let errorCount = 0
    let totalGenerated = 0

    console.log(`\n🚀 Starting generation: ${POST_COUNT} posts in ${totalBatches} batches of ${BATCH_SIZE}`)
    console.log(`⏱️  Estimated time: ~${Math.ceil((totalBatches * 35) / 60)} minutes\n`)

    const overallStart = Date.now()

    for (let batchNum = 1; batchNum <= totalBatches; batchNum++) {
      const remaining = POST_COUNT - totalGenerated
      const currentBatchSize = Math.min(BATCH_SIZE, remaining)
      const overallProgress = ((totalGenerated / POST_COUNT) * 100).toFixed(1)

      try {
        // Generate batch (takes 30-40 seconds)
        const startGen = Date.now()
        
        const posts = await generatePostBatch(currentBatchSize, batchNum, totalBatches, (elapsed) => {
          const elapsedSeconds = Math.floor(elapsed)
          process.stdout.write(`\r⏳ Generating batch ${batchNum}/${totalBatches}... (${elapsedSeconds}s elapsed)`)
        })
        
        const genTime = ((Date.now() - startGen) / 1000).toFixed(1)
        process.stdout.write('\r') // Clear progress line
        console.log(`✅ Generated ${posts.length} posts in batch ${batchNum} (${genTime}s)`)

        // Insert posts in smaller parallel batches to avoid overwhelming the server
        process.stdout.write(`📤 Inserting ${posts.length} posts... `)
        const startInsert = Date.now()
        const INSERT_BATCH_SIZE = 10 // Insert 10 at a time
        const insertResults: PromiseSettledResult<void>[] = []

        for (let i = 0; i < posts.length; i += INSERT_BATCH_SIZE) {
          const chunk = posts.slice(i, i + INSERT_BATCH_SIZE)
          const chunkResults = await Promise.allSettled(
            chunk.map((post) => createPost(post, overrideHeader))
          )
          insertResults.push(...chunkResults)
          
          // Small delay between chunks to avoid overwhelming the server
          if (i + INSERT_BATCH_SIZE < posts.length) {
            await new Promise((resolve) => setTimeout(resolve, 100))
          }
        }

        const insertTime = ((Date.now() - startInsert) / 1000).toFixed(1)
        const batchSuccesses = insertResults.filter((r) => r.status === 'fulfilled').length
        const batchErrors = insertResults.filter((r) => r.status === 'rejected').length

        successCount += batchSuccesses
        errorCount += batchErrors
        totalGenerated += posts.length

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
              console.error(`     Post ${idx + 1}: ${errorMsg}`)
            })
            if (batchErrors > 3) {
              console.error(`     ... and ${batchErrors - 3} more`)
            }
          }
        } else {
          console.log(`✓ Done (${insertTime}s)`)
        }

        console.log(`📊 Batch ${batchNum}/${totalBatches} complete: ${batchSuccesses} created, ${batchErrors} errors`)
        console.log(`📈 Overall: ${totalGenerated}/${POST_COUNT} posts (${overallProgress}%) | Elapsed: ${overallElapsed}m | ETA: ~${estimatedRemaining}m`)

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
    console.log(`📊 Total posts: ${successCount}/${POST_COUNT} created`)
    console.log(`❌ Errors: ${errorCount} posts`)
    console.log(`⏱️  Total time: ${totalTime} minutes`)
    console.log(`⚡ Average: ${(successCount / parseFloat(totalTime)).toFixed(1)} posts/minute`)
    console.log(`${'='.repeat(60)}\n`)
  } catch (error) {
    console.error('Fatal error:', error)
    process.exit(1)
  }
}

main()

