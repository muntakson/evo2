'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { phageApi } from '@/lib/api/phage'

export default function NewPhageProject() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    template_phage: 'PhiX174',
    target_host: 'E. coli C',
    base_model: 'evo2_7b',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const project = await phageApi.createProject(formData)
      router.push(`/phage-designer/${project.id}/generate`)
    } catch (error) {
      alert('Failed to create project')
      console.error(error)
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-3xl">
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
          Create New Project
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          Configure your phage genome design project
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Project Details</CardTitle>
            <CardDescription>
              Set up the basic parameters for your phage design project
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Project Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Project Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="My Phage Design Project"
                required
              />
              <p className="text-sm text-muted-foreground">
                A descriptive name for your project
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description of your project goals..."
                rows={4}
              />
            </div>

            {/* Template Phage */}
            <div className="space-y-2">
              <Label htmlFor="template">Template Phage</Label>
              <Select
                value={formData.template_phage}
                onChange={(e) =>
                  setFormData({ ...formData, template_phage: e.target.value })
                }
              >
                <option value="PhiX174">PhiX174 (Microviridae)</option>
                <option value="Custom" disabled>
                  Custom Template (Coming Soon)
                </option>
              </Select>
              <p className="text-sm text-muted-foreground">
                PhiX174: 5,386 bp ssDNA phage, 11 genes, infects E. coli
              </p>
            </div>

            {/* Target Host */}
            <div className="space-y-2">
              <Label htmlFor="host">Target Host</Label>
              <Select
                value={formData.target_host}
                onChange={(e) =>
                  setFormData({ ...formData, target_host: e.target.value })
                }
              >
                <option value="E. coli C">E. coli C</option>
                <option value="E. coli K12" disabled>
                  E. coli K12 (Coming Soon)
                </option>
                <option value="Other" disabled>
                  Other Host (Coming Soon)
                </option>
              </Select>
              <p className="text-sm text-muted-foreground">
                The bacterial host your phage will target
              </p>
            </div>

            {/* Base Model */}
            <div className="space-y-2">
              <Label htmlFor="model">Base Model</Label>
              <Select
                value={formData.base_model}
                onChange={(e) =>
                  setFormData({ ...formData, base_model: e.target.value })
                }
              >
                <option value="evo2_7b">Evo2 7B (Recommended)</option>
                <option value="evo1_7b">Evo1 7B</option>
              </Select>
              <p className="text-sm text-muted-foreground">
                Evo2 7B: 8K context, optimized for generation
              </p>
            </div>

            {/* Info Box */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold mb-2">What happens next?</h3>
              <ol className="text-sm space-y-1 list-decimal list-inside">
                <li>Configure generation parameters (temperature, prompt, filters)</li>
                <li>Generate phage genome candidates using Evo2</li>
                <li>Apply three-tier filtering (quality, tropism, diversity)</li>
                <li>Review results and export sequences</li>
              </ol>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Link href="/phage-designer" className="flex-1">
                <Button variant="outline" className="w-full" type="button">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                className="flex-1"
                disabled={loading || !formData.name}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Create Project
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
