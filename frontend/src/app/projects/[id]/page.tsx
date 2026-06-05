'use client'

import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import {
  FolderOpen, Sparkles, Loader2, ArrowLeft, Trash2, Download,
  BarChart3, Globe, Clock, Dna
} from 'lucide-react'
import type { SavedSequenceListItem } from '@/types'

export default function ProjectDetailPage() {
  const params = useParams()
  const projectId = parseInt(params.id as string)
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.getProject(projectId),
    enabled: isAuthenticated && !isNaN(projectId),
  })

  const { data: sequences, isLoading: loadingSequences } = useQuery({
    queryKey: ['sequences', projectId],
    queryFn: () => api.listSequences(projectId),
    enabled: isAuthenticated && !isNaN(projectId),
  })

  const deleteSeqMutation = useMutation({
    mutationFn: (seqId: number) => api.deleteSequence(seqId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequences', projectId] })
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
    },
  })

  const downloadFasta = async (seq: SavedSequenceListItem) => {
    const full = await api.getSavedSequence(seq.id)
    const fasta = `>${full.name} length=${full.length} gc=${full.gc_content.toFixed(2)}%\n${full.sequence}\n`
    const blob = new Blob([fasta], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${full.name.replace(/\s+/g, '_')}.fasta`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl text-center">
        <p className="text-muted-foreground">Please login to view this project.</p>
        <Link href="/login"><Button className="mt-4">Login</Button></Link>
      </div>
    )
  }

  if (loadingProject) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl text-center">
        <p className="text-muted-foreground">Project not found.</p>
        <Link href="/projects"><Button variant="outline" className="mt-4">Back to Projects</Button></Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link href="/projects" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3 h-3" /> Back to Projects
          </Link>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <FolderOpen className="w-8 h-8 text-primary" />
            {project.name}
          </h1>
          {project.description && (
            <p className="text-muted-foreground mt-1">{project.description}</p>
          )}
          <p className="text-sm text-muted-foreground mt-1">
            {project.sequence_count} sequence{project.sequence_count !== 1 ? 's' : ''} &middot; Updated {new Date(project.updated_at).toLocaleDateString()}
          </p>
        </div>
        <Link href={`/generate?project_id=${project.id}`}>
          <Button>
            <Sparkles className="w-4 h-4 mr-2" />
            Generate New Sequence
          </Button>
        </Link>
      </div>

      {/* Sequences */}
      {loadingSequences ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : sequences && sequences.length > 0 ? (
        <div className="space-y-3">
          {sequences.map((seq: SavedSequenceListItem) => (
            <Card key={seq.id}>
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{seq.name}</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Dna className="w-3 h-3" />
                        {seq.length.toLocaleString()} bp
                      </span>
                      <Badge variant="secondary">GC {seq.gc_content.toFixed(1)}%</Badge>
                      {seq.temperature && (
                        <span>Temp: {seq.temperature}</span>
                      )}
                      {seq.prompt && (
                        <span className="font-mono text-xs truncate max-w-[120px]">Prompt: {seq.prompt}</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(seq.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Link href={`/analysis?sequence_id=${seq.id}`}>
                      <Button variant="outline" size="sm">
                        <BarChart3 className="w-4 h-4 mr-1" />
                        Analyze
                      </Button>
                    </Link>
                    <Link href={`/visualize?sequence_id=${seq.id}`}>
                      <Button variant="outline" size="sm">
                        <Globe className="w-4 h-4 mr-1" />
                        Visualize
                      </Button>
                    </Link>
                    <Button variant="outline" size="sm" onClick={() => downloadFasta(seq)}>
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-red-600"
                      onClick={() => {
                        if (confirm(`Delete "${seq.name}"?`)) {
                          deleteSeqMutation.mutate(seq.id)
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Dna className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-lg font-medium mb-2">No sequences yet</p>
            <p className="text-muted-foreground mb-4">
              Generate a sequence and save it to this project.
            </p>
            <Link href={`/generate?project_id=${project.id}`}>
              <Button>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Sequence
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
