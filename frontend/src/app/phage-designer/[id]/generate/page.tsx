'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { ArrowLeft, Loader2, Sparkles, Play, CheckCircle2, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { phageApi, PhageProject, GenerationJob } from '@/lib/api/phage'

export default function PhageGeneratePage() {
  const params = useParams()
  const router = useRouter()
  const projectId = parseInt(params.id as string)

  const [project, setProject] = useState<PhageProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [currentJob, setCurrentJob] = useState<GenerationJob | null>(null)

  const [params_gen, setParamsGen] = useState({
    prompt: 'GAGTTT',
    temperature: 0.8,
    numSequences: 10,
    constraints: {
      apply_quality_filter: true,
      apply_tropism_filter: true,
      apply_diversity_filter: true,
    },
  })

  useEffect(() => {
    loadProject()
  }, [projectId])

  const loadProject = async () => {
    try {
      const data = await phageApi.getProject(projectId)
      setProject(data)
    } catch (error) {
      console.error('Failed to load project:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)

    try {
      // Submit job
      const response = await phageApi.submitGeneration(projectId, {
        prompt_sequence: params_gen.prompt,
        temperature: params_gen.temperature,
        num_sequences: params_gen.numSequences,
        constraints: params_gen.constraints,
      })

      // Poll for completion
      await phageApi.pollJobUntilComplete(
        response.job_id,
        (job) => {
          setCurrentJob(job)
        }
      )

      // Redirect to results
      router.push(`/phage-designer/${projectId}/results`)
    } catch (error) {
      console.error('Generation failed:', error)
      alert('Generation failed. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  const progress = currentJob
    ? (currentJob.sequences_generated / currentJob.num_sequences) * 100
    : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <p className="text-red-800">Project not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-5xl">
      {/* Back Button */}
      <Link href="/phage-designer">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Projects
        </Button>
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold flex items-center gap-3">
          <Sparkles className="w-10 h-10 text-yellow-500" />
          {project.name}
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          Configure generation parameters and launch phage genome generation
        </p>
      </div>

      <div className="grid gap-6">
        {/* Parameters Card */}
        <Card>
          <CardHeader>
            <CardTitle>Generation Parameters</CardTitle>
            <CardDescription>
              Configure EVO2 model parameters for phage genome generation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Prompt */}
            <div className="space-y-2">
              <Label htmlFor="prompt">
                Prompt Sequence
                <Badge variant="secondary" className="ml-2">
                  {params_gen.prompt.length} nt
                </Badge>
              </Label>
              <Input
                id="prompt"
                value={params_gen.prompt}
                onChange={(e) => {
                  const value = e.target.value.toUpperCase().replace(/[^ACGT]/g, '')
                  setParamsGen({ ...params_gen, prompt: value })
                }}
                placeholder="GAGTTT"
                className="font-mono text-lg"
                maxLength={20}
                disabled={generating}
              />
              <p className="text-sm text-muted-foreground">
                Start sequence from ΦX174 consensus (4-9 nucleotides recommended)
              </p>
            </div>

            {/* Temperature */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>
                  Temperature
                  <Badge variant="secondary" className="ml-2">
                    {params_gen.temperature.toFixed(2)}
                  </Badge>
                </Label>
                <span className="text-sm text-muted-foreground">
                  {params_gen.temperature < 0.75
                    ? 'Conservative'
                    : params_gen.temperature > 0.85
                    ? 'Creative'
                    : 'Balanced'}
                </span>
              </div>
              <Slider
                value={[params_gen.temperature]}
                onValueChange={(value) =>
                  setParamsGen({ ...params_gen, temperature: value[0] })
                }
                min={0.5}
                max={1.0}
                step={0.05}
                disabled={generating}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0.5</span>
                <span>0.7-0.9 (Optimal)</span>
                <span>1.0</span>
              </div>
            </div>

            {/* Number of Sequences */}
            <div className="space-y-2">
              <Label htmlFor="numSequences">Number of Sequences</Label>
              <Input
                id="numSequences"
                type="number"
                value={params_gen.numSequences}
                onChange={(e) =>
                  setParamsGen({
                    ...params_gen,
                    numSequences: parseInt(e.target.value) || 1,
                  })
                }
                min={1}
                max={100}
                disabled={generating}
              />
              <p className="text-sm text-muted-foreground">
                Generate multiple candidates (1-100). More sequences = better diversity.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Filters Card */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Settings</CardTitle>
            <CardDescription>
              Three-tier filtering pipeline (Quality → Tropism → Diversity)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Quality Filter */}
            <div className="flex items-start space-x-3 p-3 rounded-lg border bg-green-50 border-green-200">
              <Checkbox
                id="quality"
                checked={params_gen.constraints.apply_quality_filter}
                onCheckedChange={(checked) =>
                  setParamsGen({
                    ...params_gen,
                    constraints: {
                      ...params_gen.constraints,
                      apply_quality_filter: checked as boolean,
                    },
                  })
                }
                disabled={generating}
              />
              <div className="grid gap-1.5 leading-none flex-1">
                <label
                  htmlFor="quality"
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Quality Control (Tier 1)
                </label>
                <p className="text-sm text-muted-foreground">
                  Length 4-6 kb • GC 30-65% • No long homopolymers • ≥7 genes
                </p>
              </div>
            </div>

            {/* Tropism Filter */}
            <div className="flex items-start space-x-3 p-3 rounded-lg border bg-blue-50 border-blue-200">
              <Checkbox
                id="tropism"
                checked={params_gen.constraints.apply_tropism_filter}
                onCheckedChange={(checked) =>
                  setParamsGen({
                    ...params_gen,
                    constraints: {
                      ...params_gen.constraints,
                      apply_tropism_filter: checked as boolean,
                    },
                  })
                }
                disabled={generating}
              />
              <div className="grid gap-1.5 leading-none flex-1">
                <label
                  htmlFor="tropism"
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Tropism Filter (Tier 2)
                </label>
                <p className="text-sm text-muted-foreground">
                  Spike protein ≥60% identity to ΦX174 (ensures E. coli C targeting)
                </p>
              </div>
            </div>

            {/* Diversity Filter */}
            <div className="flex items-start space-x-3 p-3 rounded-lg border bg-purple-50 border-purple-200">
              <Checkbox
                id="diversity"
                checked={params_gen.constraints.apply_diversity_filter}
                onCheckedChange={(checked) =>
                  setParamsGen({
                    ...params_gen,
                    constraints: {
                      ...params_gen.constraints,
                      apply_diversity_filter: checked as boolean,
                    },
                  })
                }
                disabled={generating}
              />
              <div className="grid gap-1.5 leading-none flex-1">
                <label
                  htmlFor="diversity"
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Diversity Filter (Tier 3)
                </label>
                <p className="text-sm text-muted-foreground">
                  AAI &lt;95% • 10-12 genes • Novel architecture
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress Card (shown when generating) */}
        {generating && currentJob && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {currentJob.status === 'completed' ? (
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                ) : (
                  <Loader2 className="w-6 h-6 animate-spin text-yellow-500" />
                )}
                Generation Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progress} className="h-2" />

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <Badge className="ml-2">{currentJob.status}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Generated:</span>
                  <span className="ml-2 font-medium">
                    {currentJob.sequences_generated} / {currentJob.num_sequences}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Passed Quality:</span>
                  <span className="ml-2 font-medium text-green-600">
                    {currentJob.sequences_passed_quality}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Passed Tropism:</span>
                  <span className="ml-2 font-medium text-blue-600">
                    {currentJob.sequences_passed_tropism}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Button */}
        <Button
          size="lg"
          onClick={handleGenerate}
          disabled={generating || params_gen.prompt.length < 4}
          className="w-full"
        >
          {generating ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Play className="w-5 h-5 mr-2" />
              Start Generation
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
