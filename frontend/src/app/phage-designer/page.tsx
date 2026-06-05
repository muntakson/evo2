'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Sparkles, Loader2, Trash2, Eye } from 'lucide-react'
import { phageApi, PhageProject } from '@/lib/api/phage'

const statusColors: Record<string, string> = {
  created: 'bg-blue-500',
  ready: 'bg-green-500',
  generating: 'bg-yellow-500',
  completed: 'bg-purple-500',
  failed: 'bg-red-500',
}

export default function PhageDesignerDashboard() {
  const [projects, setProjects] = useState<PhageProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      setLoading(true)
      const data = await phageApi.listProjects()
      setProjects(data)
    } catch (err) {
      setError('Failed to load projects')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (projectId: number) => {
    if (!confirm('Are you sure you want to delete this project?')) {
      return
    }

    try {
      await phageApi.deleteProject(projectId)
      await loadProjects()
    } catch (err) {
      alert('Failed to delete project')
      console.error(err)
    }
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Sparkles className="w-10 h-10 text-yellow-500" />
              Phage Genome Designer
            </h1>
            <p className="text-lg text-muted-foreground mt-2">
              Design novel bacteriophage genomes using the Evo2 language model
            </p>
          </div>
          <Link href="/phage-designer/new">
            <Button size="lg" className="gap-2">
              <Plus className="w-5 h-5" />
              New Project
            </Button>
          </Link>
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <Card className="bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <p className="text-red-800">{error}</p>
          </CardContent>
        </Card>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <Sparkles className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No projects yet</h2>
            <p className="text-muted-foreground mb-6">
              Create your first phage design project to get started
            </p>
            <Link href="/phage-designer/new">
              <Button size="lg">
                <Plus className="w-5 h-5 mr-2" />
                Create Project
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Card key={project.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl mb-2">{project.name}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {project.description || 'No description'}
                    </CardDescription>
                  </div>
                  <Badge
                    className={`${statusColors[project.status]} text-white ml-2`}
                  >
                    {project.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Template:</span>
                    <span className="font-medium">{project.template_phage}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Target Host:</span>
                    <span className="font-medium">{project.target_host}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Model:</span>
                    <span className="font-medium">{project.base_model}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Created:</span>
                    <span className="font-medium">
                      {new Date(project.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link href={`/phage-designer/${project.id}/generate`} className="flex-1">
                    <Button className="w-full" variant="default">
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(project.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Info Section */}
      <Card className="mt-8 bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle>About Phage Genome Design</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            This tool uses the Evo2 7B genome language model to design novel bacteriophage
            genomes following the methodology from the paper "Generative design of novel
            bacteriophages with genome language models."
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-lg">
              <h3 className="font-semibold mb-2">Quality Filters</h3>
              <p className="text-sm text-muted-foreground">
                Ensures valid genome length, GC content, and predicted genes
              </p>
            </div>
            <div className="p-4 bg-white rounded-lg">
              <h3 className="font-semibold mb-2">Tropism Filters</h3>
              <p className="text-sm text-muted-foreground">
                Validates spike protein identity for host targeting
              </p>
            </div>
            <div className="p-4 bg-white rounded-lg">
              <h3 className="font-semibold mb-2">Diversity Filters</h3>
              <p className="text-sm text-muted-foreground">
                Promotes novel sequences different from natural phages
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
