import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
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
import { formatDateTime } from '@/lib/utils'
import { adminService, type UserFormInput } from '@/services/adminService'
import type { RoleName, User, UserStatus } from '@/types/auth'

const userSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email required'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  department: z.string().min(2, 'Department is required'),
  role: z.enum(['Super Admin', 'Admin', 'Standard User']),
  status: z.enum(['active', 'inactive']),
})

export function UserManagementPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [viewingUser, setViewingUser] = useState<User | null>(null)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => adminService.listUsers(search),
  })

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UserFormInput>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      full_name: '',
      email: '',
      username: '',
      department: 'Finance Operations',
      role: 'Standard User',
      status: 'active',
    },
  })

  useEffect(() => {
    if (formOpen) {
      if (editingUser) {
        reset({
          full_name: editingUser.full_name,
          email: editingUser.email,
          username: editingUser.username,
          department: editingUser.department,
          role: editingUser.role,
          status: editingUser.status,
        })
      } else {
        reset({
          full_name: '',
          email: '',
          username: '',
          department: 'Finance Operations',
          role: 'Standard User',
          status: 'active',
        })
      }
    }
  }, [formOpen, editingUser, reset])

  const createMutation = useMutation({
    mutationFn: (input: UserFormInput) => adminService.createUser(input),
    onSuccess: () => {
      toast.success('User created.')
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Create failed.'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UserFormInput }) =>
      adminService.updateUser(id, input),
    onSuccess: () => {
      toast.success('User updated.')
      setFormOpen(false)
      setEditingUser(null)
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Update failed.'),
  })

  const toggleMutation = useMutation({
    mutationFn: (id: string) => adminService.toggleUserStatus(id),
    onSuccess: (updated) => {
      toast.success(`User ${updated.status === 'active' ? 'activated' : 'deactivated'}.`)
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => {
      toast.success('User deleted.')
      setDeletingUser(null)
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
  })

  const columns = useMemo<ColumnDef<User, unknown>[]>(
    () => [
      {
        accessorKey: 'full_name',
        header: 'User',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.full_name}</p>
            <p className="text-xs text-secondary">{row.original.email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'username',
        header: 'Username',
        cell: ({ row }) => <span className="text-xs font-mono">{row.original.username}</span>,
      },
      {
        accessorKey: 'department',
        header: 'Department',
        cell: ({ row }) => <span className="text-xs">{row.original.department}</span>,
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ row }) => (
          <span className="rounded-md border border-border bg-slate-50 px-2 py-0.5 text-xs font-medium text-foreground">
            {row.original.role}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'last_login',
        header: 'Last Login',
        cell: ({ row }) => (
          <span className="text-xs text-secondary whitespace-nowrap">
            {formatDateTime(row.original.last_login)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" title="View" onClick={() => setViewingUser(item)}>
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Edit"
                onClick={() => {
                  setEditingUser(item)
                  setFormOpen(true)
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title={item.status === 'active' ? 'Deactivate' : 'Activate'}
                onClick={() => toggleMutation.mutate(item.id)}
              >
                <Power
                  className={`h-4 w-4 ${item.status === 'active' ? 'text-warning' : 'text-success'}`}
                />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-error hover:text-error"
                title="Delete"
                onClick={() => setDeletingUser(item)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        description="Create, edit, activate/deactivate, and assign RBAC roles to platform users."
        actions={
          <Button
            onClick={() => {
              setEditingUser(null)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        }
      />

      <div className="relative w-full sm:max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search by name, email, username, department..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        data={users}
        isLoading={isLoading}
        emptyTitle="No users found"
        emptyDescription="Adjust your search or create a new user."
      />

      {/* Create / Edit Dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o)
          if (!o) setEditingUser(null)
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Create User'}</DialogTitle>
            <DialogDescription>Assign role and department permissions.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleSubmit(async (values) => {
              if (editingUser) {
                await updateMutation.mutateAsync({ id: editingUser.id, input: values })
              } else {
                await createMutation.mutateAsync(values)
              }
            })}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-name">Full Name</Label>
                <Input id="u-name" {...register('full_name')} />
                {errors.full_name && <p className="text-xs text-error">{errors.full_name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-username">Username</Label>
                <Input id="u-username" {...register('username')} />
                {errors.username && <p className="text-xs text-error">{errors.username.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-email">Email</Label>
                <Input id="u-email" type="email" {...register('email')} />
                {errors.email && <p className="text-xs text-error">{errors.email.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-dept">Department</Label>
                <Input id="u-dept" {...register('department')} />
                {errors.department && (
                  <p className="text-xs text-error">{errors.department.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  value={watch('role')}
                  onValueChange={(v) => setValue('role', v as RoleName)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Super Admin">Super Admin</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Standard User">Standard User</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={watch('status')}
                  onValueChange={(v) => setValue('status', v as UserStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingUser ? 'Save Changes' : 'Create User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View User Dialog */}
      <Dialog open={Boolean(viewingUser)} onOpenChange={(o) => !o && setViewingUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle>{viewingUser?.full_name}</DialogTitle>
              {viewingUser && <StatusBadge status={viewingUser.status} />}
            </div>
            <DialogDescription>{viewingUser?.email}</DialogDescription>
          </DialogHeader>
          {viewingUser && (
            <div className="space-y-2 rounded-md border border-border bg-slate-50 p-4 text-xs">
              <p>
                <strong>Username:</strong> {viewingUser.username}
              </p>
              <p>
                <strong>Role:</strong> {viewingUser.role}
              </p>
              <p>
                <strong>Department:</strong> {viewingUser.department}
              </p>
              <p>
                <strong>Last Login:</strong> {formatDateTime(viewingUser.last_login)}
              </p>
              <p>
                <strong>Created:</strong> {formatDateTime(viewingUser.created_at)}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingUser(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(o) => !o && setDeletingUser(null)}
        title="Delete User"
        description={`Remove user "${deletingUser?.full_name}" (${deletingUser?.email})? This action cannot be undone.`}
        confirmLabel="Delete User"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingUser) deleteMutation.mutate(deletingUser.id)
        }}
      />
    </div>
  )
}
