import * as React from 'react';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  FunnelIcon,
  Squares2X2Icon,
  ListBulletIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Badge } from '../ui/badge';
import {
  TemplateCard,
  TemplateData,
  TemplateLanguage,
  TemplateCategory,
  DifficultyLevel,
  languageConfig,
  categoryConfig,
} from './template-card';

export type ViewMode = 'grid' | 'list';
export type SortOption = 'name' | 'stars' | 'difficulty' | 'recent';

interface TemplateGalleryProps {
  templates?: TemplateData[];
  onUseTemplate?: (template: TemplateData) => void;
  onPreviewTemplate?: (template: TemplateData) => void;
  className?: string;
}

const defaultTemplates: TemplateData[] = [
  {
    id: 'basic-node',
    name: 'Basic Node.js',
    description: 'Simple Node.js project with ES modules and basic configuration',
    language: 'javascript',
    category: 'cli',
    difficulty: 'beginner',
    tags: ['nodejs', 'javascript', 'starter'],
    stars: 4.2,
    featured: false,
  },
  {
    id: 'express-api',
    name: 'Express REST API',
    description: 'Express.js REST API with structured routing, middleware, and error handling',
    language: 'javascript',
    category: 'api',
    framework: 'Express',
    difficulty: 'beginner',
    tags: ['nodejs', 'express', 'rest', 'api'],
    stars: 4.8,
    featured: true,
  },
  {
    id: 'nextjs-app',
    name: 'Next.js App',
    description: 'Full-stack Next.js application with App Router and React Server Components',
    language: 'javascript',
    category: 'web',
    framework: 'Next.js',
    difficulty: 'intermediate',
    tags: ['react', 'nextjs', 'fullstack', 'ssr'],
    stars: 4.9,
    featured: true,
  },
  {
    id: 'fastify-api',
    name: 'Fastify REST API',
    description: 'High-performance Fastify API with TypeScript and schema validation',
    language: 'typescript',
    category: 'api',
    framework: 'Fastify',
    difficulty: 'intermediate',
    tags: ['typescript', 'fastify', 'rest', 'api', 'performance'],
    stars: 4.5,
    featured: false,
  },
  {
    id: 'nestjs-api',
    name: 'NestJS API',
    description: 'Enterprise-grade NestJS API with dependency injection and modular architecture',
    language: 'typescript',
    category: 'api',
    framework: 'NestJS',
    difficulty: 'advanced',
    tags: ['typescript', 'nestjs', 'enterprise', 'di', 'modular'],
    stars: 4.7,
    featured: true,
  },
  {
    id: 'typescript-lib',
    name: 'TypeScript Library',
    description: 'TypeScript library starter with build setup, testing, and publishing config',
    language: 'typescript',
    category: 'library',
    difficulty: 'intermediate',
    tags: ['typescript', 'library', 'npm', 'package'],
    stars: 4.3,
    featured: false,
  },
  {
    id: 'basic-python',
    name: 'Basic Python',
    description: 'Simple Python project with modern project structure and tooling',
    language: 'python',
    category: 'cli',
    difficulty: 'beginner',
    tags: ['python', 'starter', 'cli'],
    stars: 4.0,
    featured: false,
  },
  {
    id: 'flask',
    name: 'Flask Web App',
    description: 'Flask web application with blueprints, templates, and database integration',
    language: 'python',
    category: 'web',
    framework: 'Flask',
    difficulty: 'beginner',
    tags: ['python', 'flask', 'web', 'templates'],
    stars: 4.4,
    featured: false,
  },
  {
    id: 'fastapi',
    name: 'FastAPI REST API',
    description: 'Modern, high-performance FastAPI REST API with async support and OpenAPI docs',
    language: 'python',
    category: 'api',
    framework: 'FastAPI',
    difficulty: 'intermediate',
    tags: ['python', 'fastapi', 'async', 'rest', 'openapi'],
    stars: 4.8,
    featured: true,
  },
  {
    id: 'basic-go',
    name: 'Basic Go',
    description: 'Simple Go project with modules and standard project layout',
    language: 'go',
    category: 'cli',
    difficulty: 'beginner',
    tags: ['go', 'golang', 'starter'],
    stars: 4.1,
    featured: false,
  },
  {
    id: 'gin-api',
    name: 'Gin REST API',
    description: 'High-performance Gin REST API with middleware and structured routing',
    language: 'go',
    category: 'api',
    framework: 'Gin',
    difficulty: 'intermediate',
    tags: ['go', 'golang', 'gin', 'rest', 'api'],
    stars: 4.6,
    featured: false,
  },
  {
    id: 'basic-rust',
    name: 'Basic Rust',
    description: 'Simple Rust project with Cargo and standard project structure',
    language: 'rust',
    category: 'cli',
    difficulty: 'intermediate',
    tags: ['rust', 'cargo', 'starter'],
    stars: 4.2,
    featured: false,
  },
  {
    id: 'axum-api',
    name: 'Axum REST API',
    description: 'Async Axum REST API with tower middleware and strong type safety',
    language: 'rust',
    category: 'api',
    framework: 'Axum',
    difficulty: 'advanced',
    tags: ['rust', 'axum', 'async', 'rest', 'api'],
    stars: 4.5,
    featured: false,
  },
];

const languageOptions: { value: TemplateLanguage | 'all'; label: string }[] = [
  { value: 'all', label: 'All Languages' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
];

const categoryOptions: { value: TemplateCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All Categories' },
  { value: 'web', label: 'Web' },
  { value: 'api', label: 'API' },
  { value: 'cli', label: 'CLI' },
  { value: 'library', label: 'Library' },
];

const difficultyOptions: { value: DifficultyLevel | 'all'; label: string }[] = [
  { value: 'all', label: 'All Levels' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'stars', label: 'Top Rated' },
  { value: 'name', label: 'Name (A-Z)' },
  { value: 'difficulty', label: 'Difficulty' },
  { value: 'recent', label: 'Recently Added' },
];

export function TemplateGallery({
  templates = defaultTemplates,
  onUseTemplate,
  onPreviewTemplate,
  className,
}: TemplateGalleryProps): JSX.Element {
  const [search, setSearch] = React.useState('');
  const [languageFilter, setLanguageFilter] = React.useState<TemplateLanguage | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = React.useState<TemplateCategory | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = React.useState<DifficultyLevel | 'all'>('all');
  const [sortOption, setSortOption] = React.useState<SortOption>('stars');
  const [viewMode, setViewMode] = React.useState<ViewMode>('grid');
  const [showFeaturedOnly, setShowFeaturedOnly] = React.useState(false);

  const filteredTemplates = React.useMemo(() => {
    let result = [...templates];

    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(searchLower) ||
          t.description.toLowerCase().includes(searchLower) ||
          t.tags.some((tag) => tag.toLowerCase().includes(searchLower)) ||
          t.framework?.toLowerCase().includes(searchLower)
      );
    }

    if (languageFilter !== 'all') {
      result = result.filter((t) => t.language === languageFilter);
    }

    if (categoryFilter !== 'all') {
      result = result.filter((t) => t.category === categoryFilter);
    }

    if (difficultyFilter !== 'all') {
      result = result.filter((t) => t.difficulty === difficultyFilter);
    }

    if (showFeaturedOnly) {
      result = result.filter((t) => t.featured);
    }

    result.sort((a, b) => {
      switch (sortOption) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'stars':
          return b.stars - a.stars;
        case 'difficulty': {
          const order: Record<DifficultyLevel, number> = { beginner: 0, intermediate: 1, advanced: 2 };
          return order[a.difficulty] - order[b.difficulty];
        }
        default:
          return 0;
      }
    });

    return result;
  }, [templates, search, languageFilter, categoryFilter, difficultyFilter, sortOption, showFeaturedOnly]);

  const hasActiveFilters =
    search !== '' ||
    languageFilter !== 'all' ||
    categoryFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    showFeaturedOnly;

  const clearFilters = () => {
    setSearch('');
    setLanguageFilter('all');
    setCategoryFilter('all');
    setDifficultyFilter('all');
    setShowFeaturedOnly(false);
  };

  const languageCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    templates.forEach((t) => {
      counts[t.language] = (counts[t.language] || 0) + 1;
    });
    return counts;
  }, [templates]);

  return (
    <div className={cn('space-y-6', className)}>
      <div
        className={cn(
          'flex flex-col gap-4 p-4 rounded-none',
          'bg-white dark:bg-brutal-black',
          'border-4 border-brutal-black dark:border-white',
          'shadow-brutal'
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FunnelIcon className="h-5 w-5 text-neon-purple" />
            <h3 className="font-heading font-bold text-lg">Templates</h3>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-mono text-muted-foreground">
              Showing{' '}
              <span className="font-bold text-foreground">{filteredTemplates.length}</span>
              {' '}of{' '}
              <span className="font-bold text-foreground">{templates.length}</span>
              {' '}templates
            </span>
            <div className="flex items-center gap-1 border-2 border-brutal-black dark:border-white">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'grid'
                    ? 'bg-brutal-black text-white dark:bg-white dark:text-brutal-black'
                    : 'hover:bg-brutal-black/10 dark:hover:bg-white/10'
                )}
              >
                <Squares2X2Icon className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'list'
                    ? 'bg-brutal-black text-white dark:bg-white dark:text-brutal-black'
                    : 'hover:bg-brutal-black/10 dark:hover:bg-white/10'
                )}
              >
                <ListBulletIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(languageConfig).map(([lang, config]) => (
            <button
              key={lang}
              onClick={() => setLanguageFilter(languageFilter === lang ? 'all' : (lang as TemplateLanguage))}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 border-2 border-brutal-black dark:border-white font-medium text-sm transition-all',
                languageFilter === lang
                  ? `${config.bgColor} text-white`
                  : 'bg-transparent hover:bg-brutal-black/5 dark:hover:bg-white/5'
              )}
            >
              <span className={cn('font-mono font-bold', languageFilter !== lang && config.color)}>
                {config.icon}
              </span>
              {config.label}
              <span className="text-xs opacity-70">({languageCounts[lang] || 0})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              variant="brutal"
              placeholder="Search templates..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              className="pl-10"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          <Select
            value={categoryFilter}
            onValueChange={(value) => setCategoryFilter(value as TemplateCategory | 'all')}
          >
            <SelectTrigger variant="brutal" className="w-full sm:w-[160px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent variant="brutal">
              {categoryOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={difficultyFilter}
            onValueChange={(value) => setDifficultyFilter(value as DifficultyLevel | 'all')}
          >
            <SelectTrigger variant="brutal" className="w-full sm:w-[160px]">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent variant="brutal">
              {difficultyOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sortOption}
            onValueChange={(value) => setSortOption(value as SortOption)}
          >
            <SelectTrigger variant="brutal" className="w-full sm:w-[160px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent variant="brutal">
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant={showFeaturedOnly ? 'brutal' : 'brutal-outline'}
            size="default"
            onClick={() => setShowFeaturedOnly(!showFeaturedOnly)}
            className="whitespace-nowrap"
          >
            <SparklesIcon className="h-4 w-4" />
            Featured
          </Button>

          {hasActiveFilters && (
            <Button
              variant="brutal-outline"
              size="default"
              onClick={clearFilters}
              className="whitespace-nowrap"
            >
              <XMarkIcon className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {filteredTemplates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 mb-4 flex items-center justify-center bg-muted rounded-full">
            <MagnifyingGlassIcon className="h-10 w-10 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-heading font-bold mb-2">No templates found</h3>
          <p className="text-muted-foreground mb-4">
            Try adjusting your filters or search terms
          </p>
          <Button variant="brutal-outline" onClick={clearFilters}>
            Clear all filters
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
              : 'flex flex-col gap-4'
          )}
        >
          {filteredTemplates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onUse={onUseTemplate}
              onPreview={onPreviewTemplate}
              className={viewMode === 'list' ? 'w-full' : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

TemplateGallery.displayName = 'TemplateGallery';

export { defaultTemplates };
