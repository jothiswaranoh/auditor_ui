import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { AccountStatus, WebsiteAccount } from '@/types/accounts'

const accountSchema = z.object({
  website_name: z.string().min(2, 'Website name is required'),
  login_url: z.string().url('Enter a valid URL (including https://)'),
  username: z.string().min(2, 'Username or email is required'),
  password: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['active', 'inactive', 'error']),
})

type FormValues = z.infer<typeof accountSchema>

interface AccountFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialAccount: WebsiteAccount | null
  isSubmitting: boolean
  onSubmit: (values: FormValues) => Promise<void>
}

export function AccountFormDialog({
  open,
  onOpenChange,
  initialAccount,
  isSubmitting,
  onSubmit,
}: AccountFormDialogProps) {
  const isEditing = Boolean(initialAccount)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      website_name: '',
      login_url: 'https://eportal.incometax.gov.in/iec/foservices/',
      username: '',
      password: '',
      description: '',
      status: 'active',
    },
  })

  useEffect(() => {
    if (open) {
      if (initialAccount) {
        reset({
          website_name: initialAccount.website_name,
          login_url: initialAccount.login_url,
          username: initialAccount.username,
          password: '',
          description: initialAccount.description,
          status: initialAccount.status,
        })
      } else {
        reset({
          website_name: '',
          login_url: 'https://eportal.incometax.gov.in/iec/foservices/',
          username: '',
          password: '',
          description: '',
          status: 'active',
        })
      }
    }
  }, [open, initialAccount, reset])

  const statusValue = watch('status')

  const handleFormSubmit = async (values: FormValues) => {
    if (!isEditing && (!values.password || values.password.trim().length < 4)) {
      setError('password', { message: 'Password (min. 4 characters) is required for new accounts' })
      return
    }
    await onSubmit(values)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Company Account' : 'Add Company Account'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update company portal credentials or status. Leave password blank to keep existing stored credentials.'
              : 'Add company login credentials for the Income Tax e-Filing portal.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="website_name">Company Name</Label>
            <Input
              id="website_name"
              placeholder="e.g., Parthi Enterprises Pvt. Ltd."
              {...register('website_name')}
            />
            {errors.website_name && (
              <p className="text-xs text-error">{errors.website_name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login_url">Portal URL</Label>
            <Input
              id="login_url"
              placeholder="https://eportal.incometax.gov.in/iec/foservices/"
              {...register('login_url')}
            />
            {errors.login_url && <p className="text-xs text-error">{errors.login_url.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="parthi@parthi.com"
                {...register('username')}
              />
              {errors.username && <p className="text-xs text-error">{errors.username.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acc_password">
                Password {isEditing && <span className="font-normal text-secondary">(optional)</span>}
              </Label>
              <Input
                id="acc_password"
                type="password"
                placeholder={isEditing ? '•••••••• (unchanged)' : 'Enter portal password'}
                {...register('password')}
              />
              {errors.password && <p className="text-xs text-error">{errors.password.message}</p>}
            </div>
          </div>

          {isEditing && (
            <div className="space-y-1.5">
              <Label>Account Status</Label>
              <Select
                value={statusValue}
                onValueChange={(val) => setValue('status', val as AccountStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Purpose of this mailbox, e.g., vendor invoices or GST notices..."
              {...register('description')}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Account'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
