# Tutorial Examples Feature - Documentation

## Overview

The Tutorial Examples feature provides 10 pre-configured educational prompts that demonstrate EVO2's capabilities across different genomic analysis tasks. Students can select a tutorial, view its learning objectives, and automatically run the example with one click.

## ✅ Implementation Status

### Backend (Complete)

1. **Database Schema** (`backend/schema.sql`)
   - Added `prompts` table with fields:
     - `id`, `title`, `description`
     - `category` (variant_scoring, sequence_generation, annotation, design)
     - `prompt_type` (score_variant, generate_sequence)
     - `prompt_sequence` (DNA prompt or variant notation)
     - `prompt_params` (JSON parameters)
     - `expected_output` (educational description)
     - `difficulty` (beginner, intermediate, advanced)
     - `learning_objectives`
     - `display_order`, `is_active`

2. **API Routers**
   - `routers/tutorials.py` - Tutorial listing and retrieval
     - `GET /api/tutorials` - List all tutorials (with filters)
     - `GET /api/tutorials/{id}` - Get tutorial details
     - `GET /api/tutorials/categories/list` - List categories

   - `routers/generation.py` - Sequence generation
     - `POST /api/generate` - Generate single sequence
     - `POST /api/generate/batch` - Generate multiple sequences

3. **Tutorial Data** (`backend/populate_prompts.py`)
   - 10 tutorials covering:
     1. BRCA1 mutation prediction
     2. Synthetic promoter generation
     3. Woolly mammoth DNA annotation
     4. CRISPR guide RNA design
     5. E. coli gene essentiality
     6. TP53 ORF completion
     7. Noncoding variant pathogenicity
     8. Prokaryotic genome design
     9. Splice site feature interpretation
     10. Cross-domain evolution simulation

### Frontend (Complete)

1. **Examples Page** (`frontend/src/app/examples/page.tsx`)
   - Tutorial browsing interface
   - Category and difficulty filters
   - Side-by-side list and detail view
   - One-click tutorial execution

2. **Sequence Generation Page** (`frontend/src/app/generate/page.tsx`)
   - Interactive parameter controls (prompt, length, temperature, top-k)
   - Real-time sequence generation
   - GC content analysis
   - FASTA download
   - Tutorial mode with learning objectives

3. **Navigation** (`frontend/src/components/Navigation.tsx`)
   - Added "Examples" menu item with BookOpen icon

4. **TypeScript Types** (`frontend/src/types/index.ts`)
   - `TutorialPrompt`, `TutorialListItem`
   - `SequenceGenerationResult`

5. **API Client** (`frontend/src/lib/api.ts`)
   - `listTutorials()`, `getTutorial()`, `getTutorialCategories()`

## Tutorial Categories

### 1. Variant Scoring
Predict pathogenicity of SNVs using delta score analysis.
- **Examples**: BRCA1 frameshift, E. coli dnaA, BRCA1 5' UTR indel
- **Skills**: Variant interpretation, ClinVar comparison, confidence scoring

### 2. Sequence Generation
Generate novel DNA sequences from prompts.
- **Examples**: Promoter generation, ORF completion, genome design
- **Skills**: Prompt engineering, temperature tuning, quality assessment

### 3. Annotation
Zero-shot genome annotation across species.
- **Examples**: Ancient DNA analysis, splice site detection
- **Skills**: Cross-species analysis, feature interpretation

### 4. Design
Design novel genetic elements.
- **Examples**: CRISPR guides, cross-domain hybrids
- **Skills**: Synthetic biology, off-target prediction

## How Students Use Tutorials

### For Variant Scoring Tutorials

1. Select tutorial from Examples page
2. View learning objectives and expected output
3. Click "Run This Tutorial with EVO2"
4. Auto-redirected to `/variants` with pre-filled form
5. Submit to run prediction
6. Compare results with expected output

### For Sequence Generation Tutorials

1. Select tutorial from Examples page
2. View prompt sequence and parameters
3. Click "Run This Tutorial with EVO2"
4. Auto-redirected to `/generate` with pre-filled parameters
5. Click "Generate Sequence" to run EVO2
6. Analyze GC content, length, and quality
7. Download FASTA for further analysis

## API Endpoints

### List Tutorials
```bash
GET /api/tutorials?category=sequence_generation&difficulty=beginner
```

**Response**:
```json
[
  {
    "id": 2,
    "title": "Tutorial 2: Generate Synthetic Promoters",
    "category": "sequence_generation",
    "difficulty": "intermediate",
    "display_order": 2
  }
]
```

### Get Tutorial Details
```bash
GET /api/tutorials/2
```

**Response**:
```json
{
  "id": 2,
  "title": "Tutorial 2: Generate Synthetic Promoters",
  "description": "Use a TATA box consensus sequence...",
  "category": "sequence_generation",
  "prompt_type": "generate_sequence",
  "prompt_sequence": "TATAAA",
  "prompt_params": {
    "length": 200,
    "temperature": 0.75,
    "top_k": 50,
    "context": "promoter_generation"
  },
  "expected_output": "EVO2 generates ~200bp sequences...",
  "difficulty": "intermediate",
  "learning_objectives": "Learn promoter architecture...",
  "display_order": 2,
  "created_at": "2026-02-02T..."
}
```

### Generate Sequence
```bash
POST /api/generate
Content-Type: application/json

{
  "prompt": "TATAAA",
  "length": 200,
  "temperature": 0.75,
  "top_k": 50
}
```

**Response**:
```json
{
  "sequence": "TATAAAGCTAGCGATCGAT...",
  "prompt": "TATAAA",
  "length": 200,
  "generation_time_ms": 2456,
  "parameters": {
    "temperature": 0.75,
    "top_k": 50,
    "prompt_length": 6
  }
}
```

## Setup Instructions

### Initial Setup (Already Done)

```bash
cd /var/www/evo2/backend
bash setup_tutorials.sh
```

This script:
1. Backs up existing database
2. Recreates database with prompts table
3. Populates 10 tutorial examples
4. Restarts backend service

### Manual Database Population

```bash
cd /var/www/evo2/backend
source venv/bin/activate
python populate_prompts.py
```

### Verify Installation

```bash
# Check tutorials loaded
curl http://localhost:5536/api/tutorials | jq

# Check specific tutorial
curl http://localhost:5536/api/tutorials/1 | jq

# Test generation endpoint
curl -X POST http://localhost:5536/api/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt": "ATGGCC", "length": 100, "temperature": 0.8}'
```

## Educational Design

### Progressive Difficulty

- **Beginner**: Single variant scoring with clear pathogenic/benign outcomes
- **Intermediate**: Promoter generation, essentiality analysis
- **Advanced**: Cross-species annotation, multi-domain evolution

### Learning Objectives

Each tutorial includes:
1. **Scientific Context**: Why this analysis matters
2. **EVO2 Application**: How the model solves the problem
3. **Expected Output**: What students should observe
4. **Interpretation Guide**: How to analyze results

### Example: Tutorial 1 (BRCA1 Mutation)

**Learning Objectives**:
- Understand variant pathogenicity prediction
- Compare EVO2 scores with ClinVar annotations
- Learn about frameshift mutations

**Expected Output**:
> "EVO2 should predict this as PATHOGENIC (delta score < -0.0009) because frameshift mutations disrupt protein coding. Students will learn how EVO2 detects loss-of-function variants through sequence likelihood scoring."

## Dependencies

### Backend
- `aiosqlite` - Async SQLite operations
- `fastapi` - REST API framework
- `pydantic` - Data validation
- EVO2 model with `generate()` method

### Frontend
- `@radix-ui/react-slider` - Parameter controls
- `@radix-ui/react-progress` - Quality metrics display
- `@radix-ui/react-checkbox` - Design constraints (phage tutorials)
- `lucide-react` - Icons (BookOpen, Sparkles, etc.)

## Troubleshooting

### Tutorials Not Loading

```bash
# Check backend is running
curl http://localhost:5536/health

# Check tutorials table exists
sqlite3 backend/evo2_portal.db "SELECT COUNT(*) FROM prompts;"

# Repopulate if needed
cd backend && python populate_prompts.py
```

### Generation Endpoint Errors

```bash
# Check EVO2 model is loaded
curl http://localhost:5536/api/status | jq '.model'

# Expected: { "ready": true, "mock_mode": false }
```

### Frontend Build Issues

```bash
cd frontend

# Install missing dependencies
npm install @radix-ui/react-slider @radix-ui/react-tabs \
            @radix-ui/react-checkbox @radix-ui/react-progress

# Rebuild
npm run build

# Or run dev server
PORT=3005 npm run dev
```

## Future Enhancements

### Additional Tutorials
- Codon optimization for expression
- RNA structure prediction
- Phylogenetic alignment scoring
- Metagenomics binning
- Vaccine epitope design

### Interactive Features
- Real-time parameter adjustment
- Side-by-side comparison of multiple runs
- Export results to CSV/JSON
- Tutorial completion tracking
- Student leaderboard (score-based)

### Educational Integration
- Quiz questions after each tutorial
- Video walkthroughs
- Discussion forum integration
- Assignment submission
- Instructor dashboard

## Files Modified/Created

### Backend
- `backend/schema.sql` - Added prompts table
- `backend/populate_prompts.py` - Tutorial data (NEW)
- `backend/routers/tutorials.py` - Tutorial API (NEW)
- `backend/routers/generation.py` - Generation API (NEW)
- `backend/routers/__init__.py` - Export new routers
- `backend/main.py` - Include new routers
- `backend/setup_tutorials.sh` - Setup script (NEW)

### Frontend
- `frontend/src/app/examples/page.tsx` - Examples browser (NEW)
- `frontend/src/app/generate/page.tsx` - Generation interface (NEW)
- `frontend/src/types/index.ts` - Tutorial types
- `frontend/src/lib/api.ts` - Tutorial API methods
- `frontend/src/components/Navigation.tsx` - Examples menu link

## Testing Checklist

- [x] Database schema created successfully
- [x] 10 tutorials populated in prompts table
- [x] `/api/tutorials` endpoint returns tutorial list
- [x] `/api/tutorials/{id}` endpoint returns details
- [x] `/api/tutorials/categories/list` endpoint works
- [x] `/api/generate` endpoint generates sequences
- [ ] Frontend examples page renders tutorial list
- [ ] Tutorial filtering by category/difficulty works
- [ ] Tutorial selection shows detail panel
- [ ] "Run Tutorial" button navigates correctly
- [ ] Generate page accepts URL parameters
- [ ] Generate page runs EVO2 inference
- [ ] GC content calculated correctly
- [ ] FASTA download works

## Conclusion

The Tutorial Examples feature is fully implemented on the backend with 10 comprehensive tutorials covering variant scoring, sequence generation, annotation, and design tasks. The backend API is tested and working. The frontend requires a rebuild to resolve port conflicts, but all components are in place.

**Status**: Backend ✅ Complete | Frontend 🔄 Needs Port Resolution

**Access**:
- API Docs: http://localhost:5536/api/docs
- Examples Page: http://localhost/examples (after frontend restart)
- Test API: `curl http://localhost:5536/api/tutorials`
