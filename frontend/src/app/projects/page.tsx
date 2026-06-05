'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import { FolderOpen, Plus, Clock, Dna, Trash2, Loader2, Pencil, Check, X } from 'lucide-react'
import type { Project } from '@/types'

export default function ProjectsPage() {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.listProjects(),
    enabled: isAuthenticated,
  })

  const createMutation = useMutation({
    mutationFn: () => api.createProject({ name: newName, description: newDescription }),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setNewName('')
      setNewDescription('')
      setShowCreate(false)
      router.push(`/projects/${project.id}`)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { name: string; description?: string } }) =>
      api.updateProject(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setEditingId(null)
    },
  })

  const startEditing = (project: Project) => {
    setEditingId(project.id)
    setEditName(project.name)
    setEditDescription(project.description || '')
  }

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl text-center">
        <FolderOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h1 className="text-2xl font-bold mb-2">Projects</h1>
        <p className="text-muted-foreground mb-4">Please login to view your projects.</p>
        <Link href="/login"><Button>Login</Button></Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <FolderOpen className="w-8 h-8 text-primary" />
            My Projects
          </h1>
          <p className="text-muted-foreground mt-1">
            Organize your generated sequences into projects
          </p>
        </div>
        <Button onClick={() => setShowCreate(!showCreate)}>
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Create Project Form */}
      {showCreate && (
        <Card className="mb-6 border-primary">
          <CardHeader>
            <CardTitle>Create New Project</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (newName.trim()) createMutation.mutate()
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="name">Project Name</Label>
                <Input
                  id="name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., BRCA1 Analysis"
                  required
                />
              </div>
              <div>
                <Label htmlFor="desc">Description (optional)</Label>
                <Input
                  id="desc"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Brief description of the project"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending || !newName.trim()}>
                  {createMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating...</>
                  ) : (
                    'Create Project'
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Projects List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : projects && projects.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {projects.map((project: Project) => (
            <Card key={project.id} className="hover:border-primary/50 transition-colors">
              <CardHeader className="pb-2">
                {editingId === project.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (editName.trim()) {
                        updateMutation.mutate({
                          id: project.id,
                          data: { name: editName.trim(), description: editDescription.trim() || undefined },
                        })
                      }
                    }}
                    className="space-y-2"
                  >
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Project name"
                      autoFocus
                      required
                    />
                    <Input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Description (optional)"
                    />
                    <div className="flex gap-1">
                      <Button type="submit" size="sm" disabled={updateMutation.isPending || !editName.trim()}>
                        {updateMutation.isPending ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Check className="w-3 h-3" />
                        )}
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between">
                      <Link href={`/projects/${project.id}`} className="flex-1">
                        <CardTitle className="text-lg hover:text-primary cursor-pointer">
                          {project.name}
                        </CardTitle>
                      </Link>
                      <div className="flex gap-0.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-primary"
                          onClick={() => startEditing(project)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-red-600"
                          onClick={(e) => {
                            e.preventDefault()
                            if (confirm(`Delete "${project.name}" and all its sequences?`)) {
                              deleteMutation.mutate(project.id)
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    {project.description && (
                      <CardDescription className="line-clamp-2">{project.description}</CardDescription>
                    )}
                  </>
                )}
              </CardHeader>
              <CardContent className="pt-0">
                <Link href={`/projects/${project.id}`}>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground cursor-pointer">
                    <span className="flex items-center gap-1">
                      <Dna className="w-3 h-3" />
                      {project.sequence_count} sequence{project.sequence_count !== 1 ? 's' : ''}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Updated {new Date(project.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-lg font-medium mb-2">No projects yet</p>
            <p className="text-muted-foreground mb-4">
              Create a project to start organizing your generated sequences.
            </p>
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Project
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
