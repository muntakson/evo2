'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import api from '@/lib/api'
import { Search, Dna, ExternalLink } from 'lucide-react'
import type { GeneInfo, ClinVarVariant } from '@/types'

const COMMON_GENES = ['BRCA1', 'BRCA2', 'TP53', 'EGFR', 'KRAS', 'BRAF', 'PIK3CA', 'PTEN']

export default function GenesPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGene, setSelectedGene] = useState<GeneInfo | null>(null)

  // Search genes
  const { data: searchResults } = useQuery({
    queryKey: ['genes', 'search', searchQuery],
    queryFn: () => api.searchGenes(searchQuery),
    enabled: searchQuery.length >= 2,
  })

  // Get gene variants from ClinVar
  const { data: geneVariants, isLoading: variantsLoading } = useQuery({
    queryKey: ['gene', 'variants', selectedGene?.symbol],
    queryFn: () => api.getGeneVariants(selectedGene!.symbol),
    enabled: !!selectedGene,
  })

  const handleGeneSelect = async (symbol: string) => {
    try {
      const gene = await api.getGene(symbol)
      setSelectedGene(gene)
    } catch {
      // Gene not in cache, create a temporary one
      setSelectedGene({
        symbol,
        chromosome: 'unknown',
        start_position: 0,
        end_position: 0,
      })
    }
    setSearchQuery('')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Gene Browser</h1>
        <p className="text-muted-foreground">
          Search for genes and explore known ClinVar variants
        </p>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search Genes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
              placeholder="Search by gene symbol (e.g., BRCA1)"
            />
            {searchResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                {searchResults.map((gene) => (
                  <button
                    key={gene.symbol}
                    onClick={() => handleGeneSelect(gene.symbol)}
                    className="w-full px-4 py-2 text-left hover:bg-slate-50 border-b last:border-b-0"
                  >
                    <div className="font-medium">{gene.symbol}</div>
                    <div className="text-sm text-muted-foreground">
                      {gene.name || gene.chromosome}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Common Genes */}
          <div>
            <div className="text-sm text-muted-foreground mb-2">Common cancer genes:</div>
            <div className="flex flex-wrap gap-2">
              {COMMON_GENES.map((symbol) => (
                <Button
                  key={symbol}
                  variant="outline"
                  size="sm"
                  onClick={() => handleGeneSelect(symbol)}
                >
                  {symbol}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Gene */}
      {selectedGene && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Dna className="w-5 h-5 text-primary" />
              {selectedGene.symbol}
            </CardTitle>
            <CardDescription>
              {selectedGene.name}
              {selectedGene.chromosome !== 'unknown' && (
                <span className="ml-2">
                  | {selectedGene.chromosome}:{selectedGene.start_position.toLocaleString()}-{selectedGene.end_position.toLocaleString()}
                  {selectedGene.strand && ` (${selectedGene.strand})`}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 mb-4">
              <a
                href={`https://www.ncbi.nlm.nih.gov/clinvar/?term=${selectedGene.symbol}[gene]`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-3 h-3 mr-1" />
                  ClinVar
                </Button>
              </a>
              <a
                href={`https://www.genenames.org/tools/search/#!/?query=${selectedGene.symbol}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-3 h-3 mr-1" />
                  HGNC
                </Button>
              </a>
            </div>

            {/* ClinVar Variants */}
            <div>
              <h4 className="font-medium mb-2">Known ClinVar Variants</h4>
              {variantsLoading ? (
                <div className="text-muted-foreground">Loading variants...</div>
              ) : geneVariants && geneVariants.length > 0 ? (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {geneVariants.map((variant: ClinVarVariant) => (
                    <div
                      key={variant.clinvar_id}
                      className="p-3 bg-slate-50 rounded-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-mono text-sm">
                            {variant.title || `ClinVar: ${variant.clinvar_id}`}
                          </div>
                          {variant.protein_change && (
                            <div className="text-sm text-muted-foreground">
                              {variant.protein_change}
                            </div>
                          )}
                        </div>
                        <Badge
                          variant={
                            variant.clinical_significance?.toLowerCase().includes('pathogenic')
                              ? 'destructive'
                              : variant.clinical_significance?.toLowerCase().includes('benign')
                              ? 'success'
                              : 'secondary'
                          }
                        >
                          {variant.clinical_significance || 'Unknown'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-muted-foreground">
                  No variants found or unable to fetch from ClinVar
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
