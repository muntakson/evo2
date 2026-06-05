'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Loader2, Download, CheckCircle2, XCircle } from 'lucide-react'
import { phageApi, PhageProject, PhageSequenceSummary, GenerationJob } from '@/lib/api/phage'

export default function PhageResultsPage() {
  const params = useParams()
  const projectId = parseInt(params.id as string)

  const [project, setProject] = useState<PhageProject | null>(null)
  const [sequences, setSequences] = useState<PhageSequenceSummary[]>([])
  const [jobs, setJobs] = useState<GenerationJob[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'passed'>('all')

  useEffect(() => {
    loadData()
  }, [projectId])

  const loadData = async () => {
    try {
      const projectData = await phageApi.getProject(projectId)
      setProject(projectData)

      // For now, we'll load all sequences
      // In a real implementation, we'd need to track job IDs
      // TODO: Add endpoint to list project sequences
      setLoading(false)
    } catch (error) {
      console.error('Failed to load data:', error)
      setLoading(false)
    }
  }

  const handleExport = async (sequenceId: number, identifier: string) => {
    try {
      const blob = await phageApi.exportFasta(sequenceId)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${identifier}.fasta`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      alert('Failed to export sequence')
      console.error(error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Back Button */}
      <Link href="/phage-designer">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Projects
        </Button>
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold">{project?.name}</h1>
        <p className="text-lg text-muted-foreground mt-2">Generation Results</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Generated</CardDescription>
            <CardTitle className="text-3xl">{sequences.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Passed Quality</CardDescription>
            <CardTitle className="text-3xl text-green-600">
              {sequences.filter((s) => s.passed_quality_filter).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Passed Tropism</CardDescription>
            <CardTitle className="text-3xl text-blue-600">
              {sequences.filter((s) => s.passed_tropism_filter).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Passed All Filters</CardDescription>
            <CardTitle className="text-3xl text-purple-600">
              {
                sequences.filter(
                  (s) =>
                    s.passed_quality_filter &&
                    s.passed_tropism_filter &&
                    s.passed_diversity_filter
                ).length
              }
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4">
        <Button
          variant={filter === 'all' ? 'default' : 'outline'}
          onClick={() => setFilter('all')}
        >
          All Sequences
        </Button>
        <Button
          variant={filter === 'passed' ? 'default' : 'outline'}
          onClick={() => setFilter('passed')}
        >
          Passed Filters Only
        </Button>
      </div>

      {/* Sequences Table */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Sequences</CardTitle>
          <CardDescription>
            {filter === 'passed'
              ? 'Sequences that passed all enabled filters'
              : 'All generated sequences'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sequences.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                No sequences yet. Go to the Generate page to create sequences.
              </p>
              <Link href={`/phage-designer/${projectId}/generate`}>
                <Button className="mt-4">Start Generation</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {sequences
                .filter((seq) => {
                  if (filter === 'passed') {
                    return (
                      seq.passed_quality_filter &&
                      seq.passed_tropism_filter &&
                      seq.passed_diversity_filter
                    )
                  }
                  return true
                })
                .map((seq) => (
                  <div
                    key={seq.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="font-mono font-medium">{seq.sequence_identifier}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {seq.length} bp • GC: {seq.gc_content.toFixed(1)}% • Genes:{' '}
                        {seq.num_predicted_genes || 'N/A'}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Filter Status Badges */}
                      <div className="flex gap-1">
                        {seq.passed_quality_filter ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" title="Quality: Pass" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" title="Quality: Fail" />
                        )}
                        {seq.passed_tropism_filter ? (
                          <CheckCircle2 className="w-5 h-5 text-blue-500" title="Tropism: Pass" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" title="Tropism: Fail" />
                        )}
                        {seq.passed_diversity_filter ? (
                          <CheckCircle2
                            className="w-5 h-5 text-purple-500"
                            title="Diversity: Pass"
                          />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" title="Diversity: Fail" />
                        )}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExport(seq.id, seq.sequence_identifier)}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        FASTA
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
