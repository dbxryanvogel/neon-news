import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { createPost } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { CreatePostInput, Post } from '@/lib/types/api'
import { generateId } from '@/lib/utils'

export function useCreatePost() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: (data: CreatePostInput) => createPost(data),
    onSuccess: (newPost) => {
      // Invalidate posts lists
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.lists() })
      
      // Set the new post in cache
      queryClient.setQueryData(queryKeys.posts.detail(newPost.id), newPost)
      
      // Redirect to new post
      router.push(`/posts/${newPost.id}`)
    },
  })
}

