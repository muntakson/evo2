'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'
import { useAuth } from '@/lib/auth'
import {
  Dna, FlaskConical, Search, Activity, CheckCircle, XCircle,
  FolderOpen, Sparkles, Clock, ArrowRight, BookOpen,
  GraduationCap, Bug, BarChart3, Globe, Brain,
  Microscope, TestTube, Layers, Zap, ChevronRight,
  GitBranch, Database, Cpu, FileText
} from 'lucide-react'
import type { Project } from '@/types'

/* Floating DNA base decoration */
function DnaBase({ letter, className }: { letter: string; className: string }) {
  const colorMap: Record<string, string> = {
    A: 'text-red-400/30', T: 'text-blue-400/30',
    G: 'text-emerald-400/30', C: 'text-amber-400/30',
  }
  return (
    <span className={`absolute font-mono font-bold text-2xl select-none pointer-events-none ${colorMap[letter] || 'text-white/20'} ${className}`}>
      {letter}
    </span>
  )
}

export default function HomePage() {
  const { isAuthenticated, user } = useAuth()

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.getHealth(),
    refetchInterval: 30000,
  })

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.listProjects(),
    enabled: isAuthenticated,
  })

  return (
    <div className="space-y-10 pb-8">
      {/* ========== HERO SECTION ========== */}
      <section className="relative -mx-4 -mt-8 overflow-hidden rounded-b-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 px-6 py-20 text-white animate-gradient">
        {/* Background decoration: gradient orbs */}
        <div className="absolute top-10 left-10 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-violet-500/15 rounded-full blur-3xl animate-pulse-soft animation-delay-2000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-indigo-500/10 rounded-full blur-3xl" />

        {/* Floating DNA bases */}
        <DnaBase letter="A" className="top-16 left-[15%] animate-float text-3xl" />
        <DnaBase letter="T" className="top-24 right-[20%] animate-float-delayed text-xl" />
        <DnaBase letter="G" className="bottom-20 left-[25%] animate-float-delayed text-4xl" />
        <DnaBase letter="C" className="bottom-28 right-[15%] animate-float text-2xl" />
        <DnaBase letter="A" className="top-1/3 left-[8%] animate-float animation-delay-1000 text-lg" />
        <DnaBase letter="T" className="top-1/2 right-[8%] animate-float-delayed animation-delay-1500 text-3xl" />
        <DnaBase letter="G" className="bottom-1/3 left-[40%] animate-float animation-delay-2000 text-xl" />
        <DnaBase letter="C" className="top-12 left-[55%] animate-float-delayed animation-delay-3000 text-2xl" />

        {/* Hero content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          {/* Icon cluster */}
          <div className="flex justify-center mb-2">
            <div className="relative">
              <div className="w-20 h-20 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                <Dna className="w-10 h-10 text-blue-300" />
              </div>
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-400 rounded-full flex items-center justify-center">
                <Zap className="w-3 h-3 text-white" />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Badge className="bg-white/10 text-white/90 border-white/20 hover:bg-white/20 backdrop-blur-sm text-xs tracking-wider uppercase">
              Arc Institute Foundation Model
            </Badge>
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
              EVO2 Genomic
              <span className="block bg-gradient-to-r from-blue-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                Portal
              </span>
            </h1>
            <p className="text-lg md:text-xl text-blue-100/80 max-w-2xl mx-auto leading-relaxed">
              Generate, analyze, and predict DNA sequences with the <strong className="text-white">EVO2 7B</strong> genomic
              foundation model — the largest context-length DNA language model for variant pathogenicity,
              phage genome design, and sequence analysis.
            </p>
          </div>

          {/* CTA Buttons */}
          {!isAuthenticated ? (
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link href="/login">
                <Button size="lg" className="bg-white text-slate-900 hover:bg-blue-50 font-semibold px-8 h-12 text-base">
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/tutorial">
                <Button size="lg" className="bg-white/10 border border-white/30 text-white hover:bg-white/20 backdrop-blur-sm px-8 h-12 text-base shadow-none">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Explore Tutorials
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link href="/projects">
                <Button size="lg" className="bg-white text-slate-900 hover:bg-blue-50 font-semibold px-8 h-12 text-base">
                  <FolderOpen className="w-4 h-4 mr-2" />
                  My Projects
                </Button>
              </Link>
              <Link href="/generate">
                <Button size="lg" className="bg-white/10 border border-white/30 text-white hover:bg-white/20 backdrop-blur-sm px-8 h-12 text-base shadow-none">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Sequence
                </Button>
              </Link>
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 max-w-3xl mx-auto">
            {[
              { value: '7B', label: 'Parameters', icon: Brain, color: 'text-blue-300' },
              { value: '8,192', label: 'bp Context Window', icon: Layers, color: 'text-cyan-300' },
              { value: '3', label: 'Analysis Pipelines', icon: GitBranch, color: 'text-emerald-300' },
              { value: '10', label: 'Tutorial Examples', icon: GraduationCap, color: 'text-violet-300' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4 text-center">
                <stat.icon className={`w-5 h-5 mx-auto mb-1.5 ${stat.color}`} />
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="text-xs text-blue-200/70 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== MAIN FEATURES ========== */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Core Capabilities</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Three powerful genomic analysis pipelines powered by deep learning
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Variant Prediction */}
          <Link href="/variants" className="group">
            <div className="card-hover-lift glow-blue h-full bg-white rounded-2xl border-2 border-blue-100 p-6 space-y-4 transition-all">
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                <FlaskConical className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  Variant Pathogenicity
                  <ChevronRight className="w-4 h-4 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  Submit single nucleotide variants by genomic coordinates.
                  EVO2 scores reference vs. mutant sequences across an 8,192bp window
                  and classifies pathogenicity with BRCA1-calibrated thresholds.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">SNV Scoring</Badge>
                <Badge variant="secondary" className="text-xs">ClinVar Integration</Badge>
                <Badge variant="secondary" className="text-xs">UCSC hg38</Badge>
              </div>
            </div>
          </Link>

          {/* Phage Genome Design */}
          <Link href="/phage-designer" className="group">
            <div className="card-hover-lift glow-emerald h-full bg-white rounded-2xl border-2 border-emerald-100 p-6 space-y-4 transition-all">
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
                <Bug className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  Phage Genome Design
                  <ChevronRight className="w-4 h-4 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  Generate complete bacteriophage genomes using prompt-guided EVO2 inference.
                  Multi-stage filtering for quality, tropism, and diversity with ORF prediction
                  and GenBank export.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">Full Pipeline</Badge>
                <Badge variant="secondary" className="text-xs">ORF Prediction</Badge>
                <Badge variant="secondary" className="text-xs">BLAST</Badge>
              </div>
            </div>
          </Link>

          {/* Sequence Generation */}
          <Link href="/generate" className="group">
            <div className="card-hover-lift glow-violet h-full bg-white rounded-2xl border-2 border-violet-100 p-6 space-y-4 transition-all">
              <div className="w-12 h-12 bg-violet-50 rounded-xl flex items-center justify-center group-hover:bg-violet-100 transition-colors">
                <Sparkles className="w-6 h-6 text-violet-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  Sequence Generation
                  <ChevronRight className="w-4 h-4 text-violet-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  Provide a short DNA prompt and let EVO2 extend it with biologically
                  plausible patterns. Streaming generation with real-time progress,
                  adjustable temperature, and project-based saving.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">SSE Streaming</Badge>
                <Badge variant="secondary" className="text-xs">Temperature Control</Badge>
                <Badge variant="secondary" className="text-xs">Project Save</Badge>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ========== ANALYSIS PIPELINE ========== */}
      <section className="bg-gradient-to-r from-slate-50 via-blue-50/50 to-indigo-50/50 -mx-4 px-4 py-12 rounded-2xl">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">How It Works</h2>
            <p className="text-muted-foreground">
              From DNA input to scientific insight in four steps
            </p>
          </div>

          {/* Pipeline Steps */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Connector line (desktop only) */}
            <div className="hidden md:block absolute top-12 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-blue-300 via-indigo-300 to-emerald-300" />

            <div className="relative flex flex-col items-center text-center space-y-3">
              <div className="relative z-10 w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center border-2 border-blue-200 shadow-sm">
                <FileText className="w-7 h-7 text-blue-600" />
              </div>
              <div className="text-xs font-bold text-blue-500 tracking-widest uppercase">01</div>
              <h3 className="font-semibold text-lg">Input</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Submit variant coordinates, DNA sequences, or phage design parameters</p>
            </div>

            <div className="relative flex flex-col items-center text-center space-y-3">
              <div className="relative z-10 w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center border-2 border-indigo-200 shadow-sm">
                <Cpu className="w-7 h-7 text-indigo-600" />
              </div>
              <div className="text-xs font-bold text-indigo-500 tracking-widest uppercase">02</div>
              <h3 className="font-semibold text-lg">EVO2 Inference</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">7B parameter model processes sequences with 8,192bp context window</p>
            </div>

            <div className="relative flex flex-col items-center text-center space-y-3">
              <div className="relative z-10 w-16 h-16 bg-violet-100 rounded-2xl flex items-center justify-center border-2 border-violet-200 shadow-sm">
                <BarChart3 className="w-7 h-7 text-violet-600" />
              </div>
              <div className="text-xs font-bold text-violet-500 tracking-widest uppercase">03</div>
              <h3 className="font-semibold text-lg">Analysis</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Multi-stage scoring, filtering, and comparison against reference databases</p>
            </div>

            <div className="relative flex flex-col items-center text-center space-y-3">
              <div className="relative z-10 w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center border-2 border-emerald-200 shadow-sm">
                <Microscope className="w-7 h-7 text-emerald-600" />
              </div>
              <div className="text-xs font-bold text-emerald-500 tracking-widest uppercase">04</div>
              <h3 className="font-semibold text-lg">Results</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Interactive visualization, pathogenicity classification, GenBank export</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========== SECONDARY FEATURES ========== */}
      <section className="grid md:grid-cols-3 gap-6">
        {/* Tutorials */}
        <Link href="/examples" className="group">
          <div className="card-hover-lift glow-amber h-full bg-white rounded-2xl border-2 border-amber-100 p-6 space-y-3 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                <BookOpen className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="font-semibold text-lg">Tutorials & Examples</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              10 pre-configured examples covering variant scoring, sequence generation,
              annotation, and phage design. Bilingual English/Korean content.
            </p>
            <div className="text-sm text-amber-600 font-medium flex items-center gap-1">
              Browse Examples <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </Link>

        {/* Gene Browser */}
        <Link href="/genes" className="group">
          <div className="card-hover-lift glow-rose h-full bg-white rounded-2xl border-2 border-rose-100 p-6 space-y-3 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-rose-50 rounded-lg flex items-center justify-center group-hover:bg-rose-100 transition-colors">
                <Search className="w-5 h-5 text-rose-600" />
              </div>
              <h3 className="font-semibold text-lg">Gene Browser</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Browse genes by chromosome or search by symbol. Explore known pathogenic
              and benign variants from NCBI ClinVar with cross-references.
            </p>
            <div className="text-sm text-rose-600 font-medium flex items-center gap-1">
              Browse Genes <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </Link>

        {/* Visualization */}
        <Link href="/visualize" className="group">
          <div className="card-hover-lift glow-teal h-full bg-white rounded-2xl border-2 border-teal-100 p-6 space-y-3 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center group-hover:bg-teal-100 transition-colors">
                <Globe className="w-5 h-5 text-teal-600" />
              </div>
              <h3 className="font-semibold text-lg">Interactive Visualization</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Circular genome maps, sequence composition analysis, GC content visualization,
              and detailed infographics for generated sequences.
            </p>
            <div className="text-sm text-teal-600 font-medium flex items-center gap-1">
              Visualize <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </Link>
      </section>

      {/* ========== RECENT PROJECTS (Authenticated) ========== */}
      {isAuthenticated && projects && projects.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <FolderOpen className="w-6 h-6 text-primary" />
              Recent Projects
            </h2>
            <Link href="/projects">
              <Button variant="ghost" size="sm" className="text-muted-foreground">
                View All <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {projects.slice(0, 3).map((project: Project) => (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <div className="card-hover-lift bg-white rounded-xl border p-5 space-y-2 transition-all">
                  <h3 className="font-semibold">{project.name}</h3>
                  {project.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1">{project.description}</p>
                  )}
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Database className="w-3 h-3" />
                      {project.sequence_count} sequences
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(project.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ========== ABOUT THE MODEL ========== */}
      <section className="bg-gradient-to-br from-slate-900 to-indigo-900 -mx-4 px-6 py-12 rounded-2xl text-white relative overflow-hidden">
        {/* Subtle decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-500/10 rounded-full blur-3xl" />

        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
              <TestTube className="w-6 h-6 text-blue-300" />
            </div>
            <h2 className="text-2xl font-bold">About EVO2</h2>
          </div>

          <div className="space-y-4 text-blue-100/80 leading-relaxed">
            <p>
              <strong className="text-white">EVO2</strong> is a 7-billion parameter genomic foundation model developed by the{' '}
              <strong className="text-white">Arc Institute</strong>. Trained on diverse genomic sequences, it captures
              the deep statistical patterns of DNA — from codon usage and regulatory motifs
              to long-range genomic architecture.
            </p>
            <p>
              The model processes sequences with an <strong className="text-white">8,192 base-pair context window</strong>,
              enabling it to score variant effects, generate novel sequences, and predict functional
              elements across the genome. Combined with reference data from UCSC (hg38) and NCBI ClinVar,
              EVO2 provides a comprehensive platform for genomic analysis.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Badge className="bg-white/10 text-white/90 border-white/20">
              Autoregressive LM
            </Badge>
            <Badge className="bg-white/10 text-white/90 border-white/20">
              StripedHyena Architecture
            </Badge>
            <Badge className="bg-white/10 text-white/90 border-white/20">
              CUDA Accelerated
            </Badge>
            <Badge className="bg-white/10 text-white/90 border-white/20">
              Open Weights
            </Badge>
          </div>

          <div className="pt-2">
            <p className="text-xs text-blue-200/50">
              Reference: King et al. (2025) &ldquo;Generative design of novel bacteriophages with genome language models&rdquo;
            </p>
          </div>
        </div>
      </section>

      {/* ========== SYSTEM STATUS ========== */}
      {health && (
        <section className="bg-slate-50 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Activity className="w-4 h-4 text-muted-foreground" />
              System Status
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div className="flex items-center gap-1.5">
                {health.status === 'healthy' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-yellow-500" />
                )}
                <span className="capitalize">{health.status}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {health.model.ready ? (
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-500" />
                )}
                <span>Model: {health.model.ready ? 'Ready' : 'Loading'}</span>
                {health.model.mock_mode && (
                  <Badge variant="warning" className="text-xs">Mock</Badge>
                )}
              </div>
              <div className="text-muted-foreground">
                {health.database.variants || 0} variants &middot; {health.database.predictions || 0} predictions
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
