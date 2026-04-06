import { AlertCircle, AlertTriangle } from 'lucide-react'

interface ValidationMarkerProps {
  errors?: string[]
  warnings?: string[]
}

/**
 * Displays validation indicators on workflow nodes
 */
export function ValidationMarker({ errors, warnings }: ValidationMarkerProps) {
  if (errors?.length) {
    return (
      <div
        className="
          absolute -top-2 -right-2 z-10
          w-5 h-5 bg-red-500 rounded-full
          flex items-center justify-center
          shadow-sm animate-in fade-in zoom-in
        "
        title={errors.join('\n')}
      >
        <AlertCircle className="w-3 h-3 text-white" />
        {errors.length > 1 && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-600 rounded-full text-[8px] text-white flex items-center justify-center">
            {errors.length}
          </span>
        )}
      </div>
    )
  }

  if (warnings?.length) {
    return (
      <div
        className="
          absolute -top-2 -right-2 z-10
          w-5 h-5 bg-amber-500 rounded-full
          flex items-center justify-center
          shadow-sm animate-in fade-in zoom-in
        "
        title={warnings.join('\n')}
      >
        <AlertTriangle className="w-3 h-3 text-white" />
        {warnings.length > 1 && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-600 rounded-full text-[8px] text-white flex items-center justify-center">
            {warnings.length}
          </span>
        )}
      </div>
    )
  }

  return null
}

export default ValidationMarker
