'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import type { TutorialListItem, TutorialPrompt } from '@/types'
import { Loader2, BookOpen, Dna, Sparkles, Target, GraduationCap, ChevronDown, ChevronUp } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import { useAuth } from '@/lib/auth'

const categoryIcons = {
  variant_scoring: Dna,
  sequence_generation: Sparkles,
  annotation: BookOpen,
  design: Target
}

const categoryColors = {
  variant_scoring: 'bg-blue-100 text-blue-800',
  sequence_generation: 'bg-purple-100 text-purple-800',
  annotation: 'bg-green-100 text-green-800',
  design: 'bg-orange-100 text-orange-800'
}

const difficultyColors = {
  beginner: 'bg-green-100 text-green-800',
  intermediate: 'bg-yellow-100 text-yellow-800',
  advanced: 'bg-red-100 text-red-800'
}

const proseClasses = `prose prose-sm prose-slate max-w-none
  prose-headings:text-slate-900 prose-headings:font-bold
  prose-h2:text-lg prose-h2:mt-0 prose-h2:mb-3 prose-h2:pb-2 prose-h2:border-b
  prose-h3:text-base prose-h3:mt-4 prose-h3:mb-2
  prose-p:text-slate-600 prose-p:leading-relaxed prose-p:my-2
  prose-strong:text-slate-800
  prose-li:text-slate-600 prose-li:my-0.5
  prose-ul:my-2 prose-ol:my-2
  prose-code:text-indigo-700 prose-code:bg-indigo-50 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:before:content-[''] prose-code:after:content-['']
  prose-table:text-sm
  prose-th:bg-slate-100 prose-th:px-3 prose-th:py-1.5
  prose-td:px-3 prose-td:py-1.5 prose-td:border`

export default function ExamplesPage() {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const [tutorials, setTutorials] = useState<TutorialListItem[]>([])
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [tutorialDetails, setTutorialDetails] = useState<Record<number, TutorialPrompt>>({})
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState<number | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('')
  const [showBackground, setShowBackground] = useState<Record<number, boolean>>({})
  const detailRefs = useRef<Record<number, HTMLDivElement | null>>({})

  useEffect(() => {
    loadTutorials()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedDifficulty])

  const loadTutorials = async () => {
    try {
      setLoading(true)
      const data = await api.listTutorials(
        selectedCategory || undefined,
        selectedDifficulty || undefined
      )
      setTutorials(data)
    } catch (error) {
      console.error('Failed to load tutorials:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleTutorial = async (id: number) => {
    if (expandedId === id) {
      setExpandedId(null)
      return
    }

    setExpandedId(id)

    if (!tutorialDetails[id]) {
      try {
        setDetailLoading(id)
        const data = await api.getTutorial(id)
        setTutorialDetails(prev => ({ ...prev, [id]: data }))
      } catch (error) {
        console.error('Failed to load tutorial detail:', error)
      } finally {
        setDetailLoading(null)
      }
    }

    // Scroll into view after a short delay
    setTimeout(() => {
      detailRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 100)
  }

  const toggleBackground = (id: number) => {
    setShowBackground(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const runTutorial = (tutorial: TutorialPrompt) => {
    if (tutorial.prompt_type === 'score_variant') {
      const params = tutorial.prompt_params
      const queryParams = new URLSearchParams({
        chromosome: params.chromosome as string || '',
        position: params.position?.toString() || '',
        ref_allele: params.ref_allele as string || '',
        alt_allele: params.alt_allele as string || '',
        gene_symbol: params.gene_symbol as string || '',
        tutorial: 'true',
        tutorial_id: tutorial.id.toString()
      })
      router.push(`/variants?${queryParams.toString()}`)
    } else if (tutorial.prompt_type === 'generate_sequence') {
      const queryParams = new URLSearchParams({
        prompt: tutorial.prompt_sequence,
        length: tutorial.prompt_params.length?.toString() || '500',
        temperature: tutorial.prompt_params.temperature?.toString() || '0.8',
        tutorial: 'true',
        tutorial_id: tutorial.id.toString()
      })
      router.push(`/generate?${queryParams.toString()}`)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <GraduationCap className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Tutorial Examples</h1>
        </div>
        <p className="text-muted-foreground">
          Learn how to use EVO2 for genomic analysis through hands-on tutorials. Click a tutorial to view details and run the example.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4 flex-wrap">
        <div>
          <label className="text-sm font-medium mb-2 block">Category</label>
          <select
            className="px-4 py-2 border rounded-md"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="variant_scoring">Variant Scoring</option>
            <option value="sequence_generation">Sequence Generation</option>
            <option value="annotation">Annotation</option>
            <option value="design">Design</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium mb-2 block">Difficulty</label>
          <select
            className="px-4 py-2 border rounded-md"
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
          >
            <option value="">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-4">Available Tutorials ({tutorials.length})</h2>

      {/* Single column tutorial list */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : tutorials.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No tutorials found with the selected filters.
            </CardContent>
          </Card>
        ) : (
          tutorials.map((tutorial) => {
            const Icon = categoryIcons[tutorial.category as keyof typeof categoryIcons] || BookOpen
            const isExpanded = expandedId === tutorial.id
            const detail = tutorialDetails[tutorial.id]
            const isLoadingDetail = detailLoading === tutorial.id
            const bgVisible = showBackground[tutorial.id]

            return (
              <Card
                key={tutorial.id}
                className={`transition-shadow ${isExpanded ? 'border-primary border-2 shadow-lg' : 'hover:shadow-md cursor-pointer'}`}
              >
                {/* Card header - always clickable */}
                <CardHeader
                  className="cursor-pointer"
                  onClick={() => toggleTutorial(tutorial.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="w-5 h-5 text-primary flex-shrink-0" />
                      <CardTitle className="text-base">{tutorial.title}</CardTitle>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Badge className={categoryColors[tutorial.category as keyof typeof categoryColors]}>
                      {tutorial.category.replace('_', ' ')}
                    </Badge>
                    <Badge className={difficultyColors[tutorial.difficulty as keyof typeof difficultyColors]}>
                      {tutorial.difficulty}
                    </Badge>
                  </div>
                </CardHeader>

                {/* Expanded detail section */}
                {isExpanded && (
                  <CardContent ref={(el) => { detailRefs.current[tutorial.id] = el }}>
                    {isLoadingDetail ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    ) : detail ? (
                      <div className="space-y-4">
                        <div>
                          <h3 className="font-semibold mb-2">Description</h3>
                          <p className="text-sm text-muted-foreground">{detail.description}</p>
                        </div>

                        <div>
                          <h3 className="font-semibold mb-2">Learning Objectives</h3>
                          <p className="text-sm text-muted-foreground">{detail.learning_objectives}</p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <h3 className="font-semibold mb-2">Prompt Sequence</h3>
                            <code className="block bg-slate-100 p-3 rounded text-sm font-mono break-all">
                              {detail.prompt_sequence}
                            </code>
                          </div>
                          <div>
                            <h3 className="font-semibold mb-2">Expected Output</h3>
                            <p className="text-sm text-muted-foreground">{detail.expected_output}</p>
                          </div>
                        </div>

                        {isAuthenticated ? (
                          <Button
                            onClick={() => runTutorial(detail)}
                            className="w-full"
                            size="lg"
                          >
                            <Sparkles className="w-4 h-4 mr-2" />
                            Run This Tutorial with EVO2
                          </Button>
                        ) : (
                          <div className="space-y-2">
                            <Button
                              disabled
                              className="w-full"
                              size="lg"
                            >
                              <Sparkles className="w-4 h-4 mr-2" />
                              Run This Tutorial with EVO2
                            </Button>
                            <p className="text-center text-sm text-muted-foreground">
                              <Link href="/login" className="text-primary hover:underline font-medium">Log in</Link> to run tutorials with EVO2
                            </p>
                          </div>
                        )}

                        {/* Comprehensive Background */}
                        {detail.detailed_description && (
                          <div className="border-t pt-3">
                            <button
                              onClick={() => toggleBackground(tutorial.id)}
                              className="w-full flex items-center justify-between py-3 text-left hover:bg-slate-50 rounded-md px-2 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <BookOpen className="w-4 h-4 text-primary" />
                                <span className="font-semibold text-sm">Comprehensive Background | 상세 배경지식</span>
                                <Badge variant="outline" className="text-xs">Encyclopedia</Badge>
                              </div>
                              {bgVisible ? (
                                <ChevronUp className="w-4 h-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                              )}
                            </button>

                            {bgVisible && (
                              <div className="mt-2 space-y-6">
                                {/* English version */}
                                <div className="bg-slate-50 border rounded-lg p-5">
                                  <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-200">
                                    <span className="text-lg">🇺🇸</span>
                                    <h4 className="font-bold text-slate-700">English</h4>
                                  </div>
                                  <div className={proseClasses}>
                                    <ReactMarkdown>{detail.detailed_description}</ReactMarkdown>
                                  </div>
                                </div>

                                {/* Korean version */}
                                {detail.detailed_description_ko && (
                                  <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-5">
                                    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-blue-200">
                                      <span className="text-lg">🇰🇷</span>
                                      <h4 className="font-bold text-slate-700">한국어</h4>
                                    </div>
                                    <div className={proseClasses}>
                                      <ReactMarkdown>{detail.detailed_description_ko}</ReactMarkdown>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </CardContent>
                )}
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
