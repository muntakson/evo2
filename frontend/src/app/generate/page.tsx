'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Loader2, Sparkles, Download, Info, BarChart3, Globe, Save, Check, FolderOpen } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import type { TutorialPrompt, Project } from '@/types'

interface GenerationResult {
  sequence: string
  length: number
  gc_content: number
  generation_time_ms: number
  prompt_used: string
  parameters: {
    temperature: number
    length: number
    top_k: number
  }
}

function GenerateContent() {
  const searchParams = useSearchParams()
  const { isAuthenticated } = useAuth()

  const [prompt, setPrompt] = useState('')
  const [length, setLength] = useState(500)
  const [temperature, setTemperature] = useState(0.8)
  const [topK, setTopK] = useState(50)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tutorial, setTutorial] = useState<TutorialPrompt | null>(null)
  const [autoRunTriggered, setAutoRunTriggered] = useState(false)

  // Save to project state
  const projectIdParam = searchParams.get('project_id')
  const [showSave, setShowSave] = useState(false)
  const [saveProjectId, setSaveProjectId] = useState<number | null>(projectIdParam ? parseInt(projectIdParam) : null)
  const [saveName, setSaveName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [autoSaveMessage, setAutoSaveMessage] = useState<string | null>(null)

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.listProjects(),
    enabled: isAuthenticated,
  })

  // Real-time progress tracking
  const [progress, setProgress] = useState<{
    current: number
    total: number
    percent: number
    speed: number
    eta_seconds: number
  } | null>(null)

  useEffect(() => {
    // Load tutorial parameters from URL
    const promptParam = searchParams.get('prompt')
    const lengthParam = searchParams.get('length')
    const tempParam = searchParams.get('temperature')
    const isTutorial = searchParams.get('tutorial') === 'true'
    const tutorialId = searchParams.get('tutorial_id')

    if (promptParam) setPrompt(promptParam)
    if (lengthParam) setLength(parseInt(lengthParam))
    if (tempParam) setTemperature(parseFloat(tempParam))

    // Load tutorial details if this is from a tutorial
    if (isTutorial && tutorialId) {
      api.getTutorial(parseInt(tutorialId)).then(setTutorial).catch(console.error)
    }

    // Auto-run if it's a tutorial and not already triggered
    if (isTutorial && promptParam && !autoRunTriggered) {
      setAutoRunTriggered(true)
      // Pass the prompt and length directly since state may not be updated yet
      const targetLength = lengthParam ? parseInt(lengthParam) : 500
      const targetTemp = tempParam ? parseFloat(tempParam) : 0.8
      setTimeout(() => handleGenerate(promptParam, targetLength, targetTemp), 500)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const handleGenerate = async (overridePrompt?: string, overrideLength?: number, overrideTemp?: number) => {
    const currentPrompt = overridePrompt || prompt
    const currentLength = overrideLength || length
    const currentTemp = overrideTemp || temperature

    if (!currentPrompt || currentPrompt.length < 4) {
      setError('Prompt must be at least 4 nucleotides long')
      return
    }

    // Validate DNA sequence
    const validBases = /^[ACGT]+$/i
    if (!validBases.test(currentPrompt)) {
      setError('Prompt must contain only DNA bases (A, C, G, T)')
      return
    }

    try {
      setGenerating(true)
      setError(null)
      setProgress(null)

      // Use streaming for long sequences (>1000bp) to show real-time progress
      const useStreaming = currentLength > 1000

      if (useStreaming) {
        // Streaming endpoint with Server-Sent Events
        const response = await fetch('/api/generate/stream', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${api.getToken()}`
          },
          body: JSON.stringify({
            prompt: currentPrompt.toUpperCase(),
            length: currentLength,
            temperature: currentTemp,
            top_k: topK
          })
        })

        if (!response.ok) {
          throw new Error(`Generation failed: ${response.statusText}`)
        }

        // Read SSE stream
        const reader = response.body?.getReader()
        const decoder = new TextDecoder()

        if (!reader) {
          throw new Error('Stream reader not available')
        }

        let eventType = ''
        while (true) {
          const { value, done } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventType = line.substring(6).trim()
            } else if (line.startsWith('data:')) {
              try {
                const jsonStr = line.substring(5).trim()
                const data = JSON.parse(jsonStr)

                if (eventType === 'progress') {
                  setProgress(data)
                } else if (eventType === 'complete') {
                  // Calculate GC content
                  const gcCount = (data.sequence.match(/[GC]/gi) || []).length
                  const gcContent = (gcCount / data.sequence.length) * 100

                  const streamResult: GenerationResult = {
                    sequence: data.sequence,
                    length: data.sequence.length,
                    gc_content: gcContent,
                    generation_time_ms: data.generation_time_ms,
                    prompt_used: currentPrompt,
                    parameters: data.parameters
                  }
                  setResult(streamResult)
                  setProgress(null)
                  // Auto-save in tutorial mode
                  if (searchParams.get('tutorial') === 'true') {
                    autoSaveToProject(streamResult)
                  }
                } else if (eventType === 'error') {
                  throw new Error(data.message)
                }
              } catch (parseErr) {
                console.error('Failed to parse SSE data:', parseErr)
              }
            }
          }
        }
      } else {
        // Regular endpoint for short sequences
        const startTime = Date.now()
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${api.getToken()}`
          },
          body: JSON.stringify({
            prompt: currentPrompt.toUpperCase(),
            length: currentLength,
            temperature: currentTemp,
            top_k: topK
          })
        })

        if (!response.ok) {
          throw new Error(`Generation failed: ${response.statusText}`)
        }

        const data = await response.json()
        const endTime = Date.now()

        // Calculate GC content
        const gcCount = (data.sequence.match(/[GC]/gi) || []).length
        const gcContent = (gcCount / data.sequence.length) * 100

        const genResult: GenerationResult = {
          sequence: data.sequence,
          length: data.sequence.length,
          gc_content: gcContent,
          generation_time_ms: endTime - startTime,
          prompt_used: currentPrompt,
          parameters: {
            temperature: currentTemp,
            length: currentLength,
            top_k: topK
          }
        }
        setResult(genResult)
        // Auto-save in tutorial mode
        if (searchParams.get('tutorial') === 'true') {
          autoSaveToProject(genResult)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setGenerating(false)
    }
  }

  const autoSaveToProject = async (genResult: GenerationResult) => {
    if (!isAuthenticated) return

    // Get tutorial info - use state if available, otherwise fetch from URL param
    const tutorialId = searchParams.get('tutorial_id')
    let tutorialTitle = tutorial?.title
    if (!tutorialTitle && tutorialId) {
      try {
        const t = await api.getTutorial(parseInt(tutorialId))
        tutorialTitle = t.title
      } catch {
        tutorialTitle = `Tutorial ${tutorialId}`
      }
    }
    if (!tutorialTitle) return

    try {
      // Find or create "Tutorial Sequences" project
      let projectList: Project[] = []
      try {
        projectList = await api.listProjects()
      } catch {
        return // Can't list projects, skip auto-save
      }

      let targetProject = projectList.find(p => p.name === 'Tutorial Sequences')
      if (!targetProject) {
        try {
          targetProject = await api.createProject({
            name: 'Tutorial Sequences',
            description: 'Auto-saved sequences from tutorial examples'
          })
        } catch {
          return // Can't create project, skip auto-save
        }
      }

      await api.saveSequence({
        project_id: targetProject.id,
        name: tutorialTitle,
        sequence: genResult.sequence,
        length: genResult.length,
        gc_content: genResult.gc_content,
        prompt: genResult.prompt_used,
        temperature: genResult.parameters.temperature,
        top_k: topK,
        generation_time_ms: genResult.generation_time_ms,
      })

      setSaveProjectId(targetProject.id)
      setSaved(true)
      setAutoSaveMessage(`Saved to "Tutorial Sequences" project`)
    } catch {
      // Auto-save is best-effort; don't show error to user
    }
  }

  const downloadFasta = () => {
    if (!result) return

    const fasta = `>EVO2_Generated_Sequence length=${result.length} gc=${result.gc_content.toFixed(2)}% temp=${temperature}\n${result.sequence}\n`
    const blob = new Blob([fasta], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'evo2_generated.fasta'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">EVO2 Sequence Generation</h1>
        <p className="text-muted-foreground">
          Generate novel DNA sequences using the EVO2 genomic foundation model. Provide a short prompt sequence
          and let EVO2 extend it based on learned genomic patterns.
        </p>
      </div>

      {tutorial && (
        <Card className="mb-6 border-primary">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg">Tutorial Mode</CardTitle>
            </div>
            <CardDescription>{tutorial.title}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-2">
              <strong>Learning Objectives:</strong> {tutorial.learning_objectives}
            </p>
            <p className="text-sm text-muted-foreground">
              <strong>Expected Output:</strong> {tutorial.expected_output}
            </p>
          </CardContent>
        </Card>
      )}

      {autoSaveMessage && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-800 p-3 rounded-lg flex items-center gap-2 text-sm">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{autoSaveMessage}</span>
          {saveProjectId && (
            <a href={`/projects/${saveProjectId}`} className="underline hover:text-green-900 ml-1">
              View Project
            </a>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Generation Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Generation Parameters</CardTitle>
            <CardDescription>Configure sequence generation settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="prompt">Prompt Sequence (DNA)</Label>
              <Input
                id="prompt"
                placeholder="ATGGCC... (4-100 nucleotides)"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value.toUpperCase())}
                className="font-mono"
                maxLength={100}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {prompt.length} / 100 characters
              </p>
            </div>

            <div>
              <Label htmlFor="length">Target Length: {length} bp</Label>
              <Slider
                id="length"
                min={100}
                max={10000}
                step={100}
                value={[length]}
                onValueChange={(val) => setLength(val[0])}
              />
            </div>

            <div>
              <Label htmlFor="temperature">Temperature: {temperature}</Label>
              <Slider
                id="temperature"
                min={0.5}
                max={1.0}
                step={0.05}
                value={[temperature]}
                onValueChange={(val) => setTemperature(val[0])}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Lower = more conservative, Higher = more creative
              </p>
            </div>

            <div>
              <Label htmlFor="topk">Top-K Sampling: {topK}</Label>
              <Slider
                id="topk"
                min={10}
                max={100}
                step={5}
                value={[topK]}
                onValueChange={(val) => setTopK(val[0])}
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded text-sm">
                {error}
              </div>
            )}

            <Button
              onClick={() => handleGenerate()}
              disabled={generating || !prompt}
              className="w-full"
              size="lg"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Sequence
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <Card>
          <CardHeader>
            <CardTitle>Generated Sequence</CardTitle>
            <CardDescription>EVO2 model output</CardDescription>
          </CardHeader>
          <CardContent>
            {!result && !generating && (
              <div className="text-center py-12 text-muted-foreground">
                <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Configure parameters and click Generate</p>
              </div>
            )}

            {generating && (
              <div className="py-8">
                <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-primary" />
                <p className="text-center text-muted-foreground mb-4">EVO2 is generating your sequence...</p>

                {progress && (
                  <div className="space-y-3 mt-6">
                    {/* Progress Bar */}
                    <div className="relative">
                      <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-500 ease-out"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <p className="text-center text-sm font-semibold mt-2">
                        {progress.percent.toFixed(1)}%
                      </p>
                    </div>

                    {/* Real-time Metrics */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="bg-slate-50 p-3 rounded">
                        <p className="text-muted-foreground text-xs">Progress</p>
                        <p className="font-semibold font-mono">
                          {progress.current.toLocaleString()} / {progress.total.toLocaleString()} bp
                        </p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded">
                        <p className="text-muted-foreground text-xs">Speed</p>
                        <p className="font-semibold font-mono">{progress.speed.toFixed(1)} bp/s</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded">
                        <p className="text-muted-foreground text-xs">ETA</p>
                        <p className="font-semibold font-mono">
                          {Math.floor(progress.eta_seconds / 60)}m {Math.floor(progress.eta_seconds % 60)}s
                        </p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded">
                        <p className="text-muted-foreground text-xs">Remaining</p>
                        <p className="font-semibold font-mono">
                          {(progress.total - progress.current).toLocaleString()} bp
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {!progress && length > 1000 && (
                  <p className="text-center text-xs text-muted-foreground mt-2">
                    Initializing generation... Progress will appear shortly.
                  </p>
                )}
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Length</Label>
                    <p className="text-2xl font-bold">{result.length} bp</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">GC Content</Label>
                    <p className="text-2xl font-bold">{result.gc_content.toFixed(1)}%</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Generation Time</Label>
                    <p className="text-lg font-semibold">{(result.generation_time_ms / 1000).toFixed(2)}s</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Temperature</Label>
                    <p className="text-lg font-semibold">{result.parameters.temperature}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground mb-2 block">Sequence Preview</Label>
                  <div className="bg-slate-100 p-3 rounded font-mono text-xs break-all max-h-48 overflow-y-auto">
                    <span className="text-primary font-bold">{result.prompt_used}</span>
                    {result.sequence.substring(result.prompt_used.length, 300)}
                    {result.sequence.length > 300 && '...'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Prompt highlighted in blue. Showing first 300bp of {result.length}bp total.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <Button onClick={downloadFasta} variant="outline" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    onClick={() => {
                      localStorage.setItem('analysisSequence', JSON.stringify({
                        sequence: result.sequence,
                        length: result.length,
                        gc_content: result.gc_content,
                        prompt: result.prompt_used,
                        temperature: result.parameters.temperature,
                        timestamp: new Date().toISOString()
                      }))
                      window.location.href = '/analysis'
                    }}
                    className="w-full"
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Analyze
                  </Button>
                  <Button
                    onClick={() => {
                      localStorage.setItem('visualizeSequence', JSON.stringify({
                        sequence: result.sequence,
                        length: result.length,
                        gc_content: result.gc_content,
                        prompt: result.prompt_used,
                        temperature: result.parameters.temperature,
                        timestamp: new Date().toISOString()
                      }))
                      window.location.href = '/visualize'
                    }}
                    className="w-full"
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    Visualize
                  </Button>
                </div>

                {/* Save to Project */}
                {isAuthenticated && (
                  <div className="pt-2">
                    {saved ? (
                      <div className="flex items-center gap-2 text-green-600 text-sm">
                        <Check className="w-4 h-4" />
                        Saved to project!{' '}
                        <a href={`/projects/${saveProjectId}`} className="underline hover:text-green-700">
                          View Project
                        </a>
                      </div>
                    ) : !showSave ? (
                      <Button variant="outline" className="w-full" onClick={() => setShowSave(true)}>
                        <Save className="w-4 h-4 mr-2" />
                        Save to Project
                      </Button>
                    ) : (
                      <div className="border rounded-lg p-3 space-y-3">
                        <div>
                          <Label htmlFor="save-project" className="text-sm">Project</Label>
                          <select
                            id="save-project"
                            className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-white"
                            value={saveProjectId ?? ''}
                            onChange={(e) => setSaveProjectId(e.target.value ? parseInt(e.target.value) : null)}
                          >
                            <option value="">Select a project...</option>
                            {projects?.map((p: Project) => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="save-name" className="text-sm">Sequence Name</Label>
                          <Input
                            id="save-name"
                            value={saveName}
                            onChange={(e) => setSaveName(e.target.value)}
                            placeholder={`Generated ${new Date().toLocaleDateString()}`}
                            className="mt-1"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={!saveProjectId || saving}
                            onClick={async () => {
                              if (!saveProjectId || !result) return
                              setSaving(true)
                              try {
                                await api.saveSequence({
                                  project_id: saveProjectId,
                                  name: saveName || `Generated ${new Date().toLocaleString()}`,
                                  sequence: result.sequence,
                                  length: result.length,
                                  gc_content: result.gc_content,
                                  prompt: result.prompt_used,
                                  temperature: result.parameters.temperature,
                                  top_k: topK,
                                  generation_time_ms: result.generation_time_ms,
                                })
                                setSaved(true)
                                setShowSave(false)
                              } catch (err) {
                                setError(err instanceof Error ? err.message : 'Failed to save')
                              } finally {
                                setSaving(false)
                              }
                            }}
                          >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Save className="w-4 h-4 mr-1" />}
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setShowSave(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function GeneratePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>}>
      <GenerateContent />
    </Suspense>
  )
}
