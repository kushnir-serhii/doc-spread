import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GOOGLE_ENABLED, useSignInWithGoogle } from '@/lib/api'
import { GENERIC_ERROR } from './auth-error-message'

/** "Continue with Google" and an "or" divider; renders nothing unless mocks are off and `VITE_GOOGLE_SIGN_IN=true`. */
export const GoogleButton = () => {
  const google = useSignInWithGoogle()
  if (!GOOGLE_ENABLED) return null
  return (
    <div className="flex flex-col gap-4">
      <Button
        type="button"
        variant="outline"
        disabled={google.isPending}
        onClick={() => google.mutate()}
        className="min-h-touch md:min-h-9"
      >
        {google.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        Continue with Google
      </Button>
      {google.isError && (
        <p role="alert" className="text-sm text-destructive">
          {GENERIC_ERROR}
        </p>
      )}
      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  )
}
