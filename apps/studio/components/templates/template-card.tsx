import * as React from 'react';
import { cva } from 'class-variance-authority';
import {
  StarIcon,
  RocketLaunchIcon,
  EyeIcon,
  CodeBracketIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { cn } from '../../lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

export type TemplateLanguage = 'javascript' | 'typescript' | 'python' | 'go' | 'rust';
export type TemplateCategory = 'web' | 'api' | 'cli' | 'library';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface TemplateData {
  id: string;
  name: string;
  description: string;
  language: TemplateLanguage;
  category: TemplateCategory;
  framework?: string;
  difficulty: DifficultyLevel;
  tags: string[];
  stars: number;
  downloads?: number;
  featured?: boolean;
}

interface TemplateCardProps {
  template: TemplateData;
  onUse?: (template: TemplateData) => void;
  onPreview?: (template: TemplateData) => void;
  isSelected?: boolean;
  className?: string;
}

const languageConfig: Record<TemplateLanguage, { label: string; color: string; bgColor: string; icon: string }> = {
  javascript: {
    label: 'JavaScript',
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500',
    icon: 'JS',
  },
  typescript: {
    label: 'TypeScript',
    color: 'text-blue-500',
    bgColor: 'bg-blue-500',
    icon: 'TS',
  },
  python: {
    label: 'Python',
    color: 'text-green-500',
    bgColor: 'bg-green-500',
    icon: 'PY',
  },
  go: {
    label: 'Go',
    color: 'text-cyan-500',
    bgColor: 'bg-cyan-500',
    icon: 'GO',
  },
  rust: {
    label: 'Rust',
    color: 'text-orange-500',
    bgColor: 'bg-orange-500',
    icon: 'RS',
  },
};

const categoryConfig: Record<TemplateCategory, { label: string; color: string }> = {
  web: { label: 'Web', color: 'bg-neon-purple' },
  api: { label: 'API', color: 'bg-neon-cyan' },
  cli: { label: 'CLI', color: 'bg-neon-pink' },
  library: { label: 'Library', color: 'bg-neon-blue' },
};

const difficultyConfig: Record<DifficultyLevel, { label: string; color: string; bars: number }> = {
  beginner: { label: 'Beginner', color: 'text-brutal-success', bars: 1 },
  intermediate: { label: 'Intermediate', color: 'text-brutal-yellow', bars: 2 },
  advanced: { label: 'Advanced', color: 'text-brutal-error', bars: 3 },
};

function LanguageIcon({
  language,
  size = 'default',
}: {
  language: TemplateLanguage;
  size?: 'sm' | 'default' | 'lg';
}): JSX.Element {
  const config = languageConfig[language];
  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    default: 'h-12 w-12 text-sm',
    lg: 'h-16 w-16 text-base',
  };

  return (
    <div
      className={cn(
        'flex items-center justify-center font-mono font-bold text-white border-2 border-brutal-black',
        config.bgColor,
        sizeClasses[size]
      )}
    >
      {config.icon}
    </div>
  );
}

function DifficultyIndicator({ difficulty }: { difficulty: DifficultyLevel }): JSX.Element {
  const config = difficultyConfig[difficulty];
  
  return (
    <div className="flex items-center gap-1.5">
      <AcademicCapIcon className={cn('h-4 w-4', config.color)} />
      <div className="flex gap-0.5">
        {[1, 2, 3].map((bar) => (
          <div
            key={bar}
            className={cn(
              'w-1.5 h-3 rounded-sm',
              bar <= config.bars ? config.color.replace('text-', 'bg-') : 'bg-muted'
            )}
          />
        ))}
      </div>
      <span className={cn('text-xs font-medium', config.color)}>{config.label}</span>
    </div>
  );
}

function StarRating({ stars, maxStars = 5 }: { stars: number; maxStars?: number }): JSX.Element {
  const normalizedStars = Math.min(Math.max(0, stars), maxStars);
  const fullStars = Math.floor(normalizedStars);
  
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: maxStars }).map((_, i) => (
        i < fullStars ? (
          <StarIconSolid key={i} className="h-4 w-4 text-brutal-yellow" />
        ) : (
          <StarIcon key={i} className="h-4 w-4 text-muted-foreground" />
        )
      ))}
      <span className="text-xs font-mono text-muted-foreground ml-1">
        {normalizedStars.toFixed(1)}
      </span>
    </div>
  );
}

export function TemplateCard({
  template,
  onUse,
  onPreview,
  isSelected = false,
  className,
}: TemplateCardProps): JSX.Element {
  const langConfig = languageConfig[template.language];
  const catConfig = categoryConfig[template.category];

  return (
    <Card
      variant="brutal"
      className={cn(
        'group relative overflow-hidden transition-all duration-300',
        'hover:shadow-brutal-lg hover:-translate-x-1 hover:-translate-y-1',
        'dark:bg-brutal-black dark:text-brutal-white dark:border-white',
        isSelected && 'ring-4 ring-neon-purple shadow-brutal-lg -translate-x-1 -translate-y-1',
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/5 via-transparent to-neon-cyan/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      {template.featured && (
        <div className="absolute top-0 right-0">
          <div className="bg-brutal-yellow text-brutal-black text-xs font-black uppercase px-3 py-1 border-b-2 border-l-2 border-brutal-black">
            Featured
          </div>
        </div>
      )}

      <CardHeader className="relative pb-2">
        <div className="flex items-start gap-4">
          <LanguageIcon language={template.language} />
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-heading font-black truncate group-hover:text-neon-purple dark:group-hover:text-neon-cyan transition-colors">
              {template.name}
            </CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge
                variant="brutal"
                size="sm"
                className={cn(catConfig.color, 'text-white border-brutal-black')}
              >
                {catConfig.label}
              </Badge>
              {template.framework && (
                <Badge variant="outline" size="sm" className="font-mono">
                  {template.framework}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <CardDescription className="line-clamp-2 mt-3">
          {template.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="relative space-y-4">
        <div className="flex items-center justify-between">
          <DifficultyIndicator difficulty={template.difficulty} />
          <StarRating stars={template.stars} />
        </div>

        {template.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {template.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 text-xs font-medium bg-brutal-black/10 dark:bg-white/10 text-brutal-black dark:text-white"
              >
                {tag}
              </span>
            ))}
            {template.tags.length > 4 && (
              <span className="px-2 py-0.5 text-xs font-medium text-muted-foreground">
                +{template.tags.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-2 border-t-2 border-brutal-black dark:border-white">
          <Button
            variant="brutal-outline"
            size="sm"
            className="flex-1 text-xs"
            onClick={() => onPreview?.(template)}
          >
            <EyeIcon className="h-3.5 w-3.5" />
            Preview
          </Button>
          <Button
            variant="brutal"
            size="sm"
            className="flex-1 text-xs bg-neon-purple text-white border-brutal-black hover:bg-neon-purple/90"
            onClick={() => onUse?.(template)}
          >
            <RocketLaunchIcon className="h-3.5 w-3.5" />
            Use Template
          </Button>
        </div>
      </CardContent>

      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple via-neon-blue to-neon-cyan opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </Card>
  );
}

TemplateCard.displayName = 'TemplateCard';

export { LanguageIcon, DifficultyIndicator, StarRating, languageConfig, categoryConfig, difficultyConfig };
