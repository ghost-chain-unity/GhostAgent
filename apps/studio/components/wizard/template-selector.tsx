import * as React from 'react';
import { CheckCircleIcon, CodeBracketIcon } from '@heroicons/react/24/solid';
import { cn } from '../../lib/utils';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';

export type TemplateLanguage = 'javascript' | 'typescript' | 'python' | 'go' | 'rust';

export interface Template {
  id: string;
  name: string;
  language: TemplateLanguage;
  description: string;
  icon?: React.ReactNode;
  tags?: string[];
  popular?: boolean;
}

interface TemplateSelectorProps {
  templates: Template[];
  selectedTemplate: string | null;
  onSelect: (templateId: string) => void;
  className?: string;
  variant?: 'default' | 'brutal' | 'compact';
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
        'flex items-center justify-center rounded-lg font-mono font-bold text-white',
        config.bgColor,
        sizeClasses[size]
      )}
    >
      {config.icon}
    </div>
  );
}

function TemplateSelector({
  templates,
  selectedTemplate,
  onSelect,
  className,
  variant = 'default',
}: TemplateSelectorProps): JSX.Element {
  if (variant === 'compact') {
    return (
      <div className={cn('grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3', className)}>
        {templates.map((template) => {
          const isSelected = selectedTemplate === template.id;
          const config = languageConfig[template.language];

          return (
            <button
              key={template.id}
              type="button"
              onClick={() => onSelect(template.id)}
              className={cn(
                'relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200',
                isSelected
                  ? 'border-neon-purple bg-neon-purple/10 shadow-glow-purple'
                  : 'border-muted-foreground/20 bg-background hover:border-neon-purple/50 hover:bg-neon-purple/5'
              )}
            >
              {isSelected && (
                <CheckCircleIcon className="absolute top-2 right-2 h-5 w-5 text-neon-purple" />
              )}
              <LanguageIcon language={template.language} size="sm" />
              <span className="text-sm font-medium text-center">{template.name}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'brutal') {
    return (
      <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4', className)}>
        {templates.map((template) => {
          const isSelected = selectedTemplate === template.id;
          const config = languageConfig[template.language];

          return (
            <button
              key={template.id}
              type="button"
              onClick={() => onSelect(template.id)}
              className="text-left"
            >
              <Card
                variant="brutal"
                className={cn(
                  'relative p-4 transition-all duration-200',
                  isSelected
                    ? 'bg-brutal-yellow shadow-brutal-lg -translate-x-1 -translate-y-1'
                    : 'bg-white hover:shadow-brutal-lg hover:-translate-x-0.5 hover:-translate-y-0.5'
                )}
              >
                {isSelected && (
                  <CheckCircleIcon className="absolute top-3 right-3 h-6 w-6 text-brutal-success" />
                )}
                {template.popular && (
                  <Badge variant="brutal" size="sm" className="absolute top-3 left-3">
                    Popular
                  </Badge>
                )}

                <div className="flex items-start gap-4 mt-4">
                  <div
                    className={cn(
                      'flex items-center justify-center h-14 w-14 border-4 border-brutal-black font-mono font-black text-lg text-white',
                      config.bgColor
                    )}
                  >
                    {config.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-black uppercase tracking-wide truncate">
                      {template.name}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                      {template.description}
                    </p>
                  </div>
                </div>

                {template.tags && template.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {template.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 text-xs font-medium bg-brutal-black/10 text-brutal-black"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4', className)}>
      {templates.map((template) => {
        const isSelected = selectedTemplate === template.id;
        const config = languageConfig[template.language];

        return (
          <button
            key={template.id}
            type="button"
            onClick={() => onSelect(template.id)}
            className="text-left"
          >
            <Card
              variant="glass"
              className={cn(
                'relative p-4 transition-all duration-300',
                isSelected
                  ? 'border-neon-purple shadow-glow-purple scale-[1.02]'
                  : 'hover:border-neon-purple/50 hover:shadow-glow-purple hover:scale-[1.01]'
              )}
            >
              {isSelected && (
                <CheckCircleIcon className="absolute top-3 right-3 h-6 w-6 text-neon-purple" />
              )}
              {template.popular && (
                <Badge variant="gradient" size="sm" className="absolute top-3 left-3">
                  Popular
                </Badge>
              )}

              <div className="flex items-start gap-4 mt-4">
                <LanguageIcon language={template.language} />
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-heading font-bold truncate">
                    {template.name}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {template.description}
                  </p>
                </div>
              </div>

              {template.tags && template.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {template.tags.map((tag) => (
                    <Badge key={tag} variant="outline" size="sm">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          </button>
        );
      })}
    </div>
  );
}

TemplateSelector.displayName = 'TemplateSelector';

export { TemplateSelector, LanguageIcon, languageConfig };
