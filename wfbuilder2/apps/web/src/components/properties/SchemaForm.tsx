import { useEffect, useMemo } from 'react'
import { useForm, type RegisterOptions } from 'react-hook-form'
import { AlertCircle } from 'lucide-react'
import Ajv from 'ajv'
import type { JSONSchema, JSONSchemaProperty, UiSchema, UiSchemaProperty } from '../../core/registry/NodeRegistry'

interface SchemaFormProps {
  /** JSON Schema defining the form structure */
  schema: JSONSchema
  /** UI Schema for customizing form layout */
  uiSchema?: UiSchema
  /** Current form data */
  defaultValues?: Record<string, unknown>
  /** Called when form data changes */
  onChange?: (data: Record<string, unknown>, isValid: boolean) => void
  /** Called on blur for auto-save */
  onBlur?: () => void
  /** Debounce delay for onChange in ms */
  debounceMs?: number
}

const ajv = new Ajv({ allErrors: true, strict: false })

/**
 * Schema-driven form renderer
 * Dynamically generates form fields based on JSON Schema
 */
export function SchemaForm({
  schema,
  uiSchema,
  defaultValues = {},
  onChange,
  onBlur,
  debounceMs = 300,
}: SchemaFormProps) {
  const {
    register,
    watch,
    reset,
    formState: { errors, isValid },
    trigger,
  } = useForm({
    mode: 'onChange',
    defaultValues,
  })

  // Reset form when defaultValues change (e.g., when selecting a different node)
  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  // Watch all form values
  const watchedValues = watch()

  // Debounced change handler
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (onChange) {
        // Validate before calling onChange
        void trigger().then(() => {
          onChange(watchedValues as Record<string, unknown>, isValid)
        })
      }
    }, debounceMs)

    return () => clearTimeout(timeout)
  }, [watchedValues, isValid, onChange, trigger, debounceMs])

  // Get property order from ui:order or use natural key order
  const propertyKeys = useMemo(() => {
    const keys = Object.keys(schema.properties || {})
    const order = uiSchema?.['ui:order']
    if (order) {
      // Sort based on ui:order, with unspecified properties at the end
      const orderMap = new Map(order.map((k, i) => [k, i]))
      return [...keys].sort((a, b) => {
        const aIndex = orderMap.get(a) ?? Infinity
        const bIndex = orderMap.get(b) ?? Infinity
        return aIndex - bIndex
      })
    }
    return keys
  }, [schema.properties, uiSchema])

  if (!schema.properties || propertyKeys.length === 0) {
    return (
      <div className="text-sm text-gray-400 text-center py-4">
        No configurable properties
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {propertyKeys.map((key) => {
        const property = schema.properties![key]
        if (!property) return null

        const uiProperty = uiSchema?.[key] as UiSchemaProperty | undefined
        const error = errors[key]?.message as string | undefined
        const required = schema.required?.includes(key)

        return (
          <SchemaField
            key={key}
            name={key}
            property={property}
            uiProperty={uiProperty}
            register={register}
            error={error}
            required={required}
            onBlur={onBlur}
          />
        )
      })}
    </div>
  )
}

interface SchemaFieldProps {
  name: string
  property: JSONSchemaProperty
  uiProperty?: UiSchemaProperty
  register: ReturnType<typeof useForm>['register']
  error?: string
  required?: boolean
  onBlur?: () => void
}

function SchemaField({
  name,
  property,
  uiProperty,
  register,
  error,
  required,
  onBlur,
}: SchemaFieldProps) {
  const label = property.title || name
  const help = uiProperty?.['ui:help'] || property.description
  const placeholder = uiProperty?.['ui:placeholder']
  const widget = uiProperty?.['ui:widget']
  const disabled = uiProperty?.['ui:disabled']
  const readOnly = uiProperty?.['ui:readonly']

  // Build validation rules for react-hook-form
  const validationRules: RegisterOptions = useMemo(() => {
    const rules: RegisterOptions = {}

    if (required) {
      rules.required = `${label} is required`
    }

    // Type-specific validation
    switch (property.type) {
      case 'string':
        if (property.minLength !== undefined) {
          rules.minLength = {
            value: property.minLength,
            message: `${label} must be at least ${property.minLength} characters`,
          }
        }
        if (property.maxLength !== undefined) {
          rules.maxLength = {
            value: property.maxLength,
            message: `${label} must be at most ${property.maxLength} characters`,
          }
        }
        break
      case 'number':
      case 'integer':
        if (property.minimum !== undefined) {
          rules.min = {
            value: property.minimum,
            message: `${label} must be at least ${property.minimum}`,
          }
        }
        if (property.maximum !== undefined) {
          rules.max = {
            value: property.maximum,
            message: `${label} must be at most ${property.maximum}`,
          }
        }
        rules.valueAsNumber = true
        break
    }

    return rules
  }, [property, required, label])

  // Determine widget type
  const widgetType = useMemo(() => {
    if (widget) return widget
    if (property.enum) return 'select'
    if (property.type === 'boolean') return 'checkbox'
    if (property.type === 'integer' || property.type === 'number') return 'number'
    if (property.format === 'textarea' || property.format === 'markdown') return 'textarea'
    if (property.format === 'code' || property.format === 'json') return 'textarea'
    return 'text'
  }, [widget, property])

  const inputClasses = `
    w-full px-3 py-2 text-sm bg-white border rounded-lg
    focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500
    transition-all
    ${error ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200'}
    ${disabled ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}
    ${widgetType === 'textarea' || widgetType === 'code' || widgetType === 'json' ? 'font-mono text-xs' : ''}
    ${widgetType === 'textarea' ? 'resize-none' : ''}
  `

  return (
    <FormField label={label} required={required} error={error} help={help}>
      {widgetType === 'textarea' || widgetType === 'code' || widgetType === 'json' ? (
        <textarea
          {...register(name, validationRules)}
          rows={widgetType === 'code' || widgetType === 'json' ? 5 : 3}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          onBlur={onBlur}
          className={inputClasses}
        />
      ) : widgetType === 'select' ? (
        <select
          {...register(name, validationRules)}
          disabled={disabled || readOnly}
          onBlur={onBlur}
          className={inputClasses}
        >
          <option value="">Select...</option>
          {(property.enum || []).map((option) => (
            <option key={String(option)} value={String(option)}>
              {String(option)}
            </option>
          ))}
        </select>
      ) : widgetType === 'checkbox' ? (
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            {...register(name)}
            disabled={disabled}
            readOnly={readOnly}
            onBlur={onBlur}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-gray-600">{placeholder || 'Enable'}</span>
        </label>
      ) : widgetType === 'number' ? (
        <input
          type="number"
          {...register(name, validationRules)}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          onBlur={onBlur}
          className={inputClasses}
        />
      ) : (
        <input
          type="text"
          {...register(name, validationRules)}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          onBlur={onBlur}
          className={inputClasses}
        />
      )}
    </FormField>
  )
}

interface FormFieldProps {
  label: string
  required?: boolean
  error?: string
  help?: string
  children: React.ReactNode
}

function FormField({ label, required, error, help, children }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1 text-xs font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {help && <p className="text-[10px] text-gray-400">{help}</p>}
      {error && (
        <p className="text-[10px] text-red-500 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Validate data against a JSON Schema using AJV
 */
export function validateSchemaData(
  schema: JSONSchema,
  data: Record<string, unknown>
): { valid: boolean; errors: string[] } {
  try {
    const validate = ajv.compile(schema)
    const valid = validate(data)

    if (!valid && validate.errors) {
      const errors = validate.errors.map((err) => {
        const path = err.instancePath || 'root'
        return `${path}: ${err.message}`
      })
      return { valid: false, errors }
    }

    return { valid: true, errors: [] }
  } catch (err) {
    return {
      valid: false,
      errors: [err instanceof Error ? err.message : 'Validation error'],
    }
  }
}

export default SchemaForm
