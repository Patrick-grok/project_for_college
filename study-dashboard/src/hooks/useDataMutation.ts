import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

interface Options<TResult> {
  successMessage?: string | ((result: TResult) => string)
  onSuccess?: (result: TResult) => void
}

export function useDataMutation<TArgs, TResult>(
  fn: (args: TArgs) => Promise<TResult>,
  options: Options<TResult> = {},
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries()
      const msg =
        typeof options.successMessage === 'function'
          ? options.successMessage(result)
          : options.successMessage
      if (msg) toast.success(msg)
      options.onSuccess?.(result)
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Не удалось сохранить')
    },
  })
}
