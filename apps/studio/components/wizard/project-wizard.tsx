import * as React from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  SparklesIcon,
  Cog6ToothIcon,
  DocumentTextIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { StepIndicator, Step } from './step-indicator';
import { TemplateSelector, Template, TemplateLanguage, languageConfig } from './template-selector';

export interface ProjectConfig {
  name: string;
  description: string;
  templateId: string;
  features: string[];
  dependencies: string[];
}

interface ProjectWizardProps {
  onComplete: (config: ProjectConfig) => void;
  onCancel?: () => void;
  className?: string;
  variant?: 'default' | 'brutal';
  initialConfig?: Partial<ProjectConfig>;
}

const defaultTemplates: Template[] = [
  {
    id: 'javascript-basic',
    name: 'Basic Node.js',
    language: 'javascript',
    description: 'Simple Node.js project with ES modules and npm scripts',
    tags: ['Node.js', 'ES Modules'],
  },
  {
    id: 'javascript-express',
    name: 'Express API',
    language: 'javascript',
    description: 'RESTful API with Express.js, middleware, and routing',
    tags: ['Express', 'REST', 'API'],
    popular: true,
  },
  {
    id: 'typescript-basic',
    name: 'TypeScript Starter',
    language: 'typescript',
    description: 'Modern TypeScript project with strict type checking',
    tags: ['TypeScript', 'ESBuild'],
  },
  {
    id: 'typescript-fastify',
    name: 'Fastify API',
    language: 'typescript',
    description: 'High-performance API with Fastify and TypeScript',
    tags: ['Fastify', 'TypeScript', 'API'],
    popular: true,
  },
  {
    id: 'python-basic',
    name: 'Python Starter',
    language: 'python',
    description: 'Clean Python project with virtual environment setup',
    tags: ['Python 3.11', 'pip'],
  },
  {
    id: 'python-fastapi',
    name: 'FastAPI',
    language: 'python',
    description: 'Modern async API with FastAPI and automatic docs',
    tags: ['FastAPI', 'async', 'OpenAPI'],
    popular: true,
  },
  {
    id: 'go-basic',
    name: 'Go Starter',
    language: 'go',
    description: 'Simple Go project with modules and standard layout',
    tags: ['Go 1.21', 'Modules'],
  },
  {
    id: 'go-gin',
    name: 'Gin API',
    language: 'go',
    description: 'Web API with Gin framework and middleware support',
    tags: ['Gin', 'REST', 'API'],
  },
  {
    id: 'rust-basic',
    name: 'Rust Starter',
    language: 'rust',
    description: 'Rust project with Cargo and standard project structure',
    tags: ['Rust', 'Cargo'],
  },
  {
    id: 'rust-axum',
    name: 'Axum API',
    language: 'rust',
    description: 'High-performance API with Axum and Tokio runtime',
    tags: ['Axum', 'Tokio', 'async'],
  },
];

const featureOptions: { id: string; label: string; description: string; default?: boolean }[] = [
  { id: 'testing', label: 'Testing', description: 'Unit and integration tests setup', default: true },
  { id: 'linting', label: 'Linting', description: 'Code quality and style checking', default: true },
  { id: 'docker', label: 'Docker', description: 'Dockerfile and compose configuration' },
  { id: 'ci', label: 'CI/CD', description: 'GitHub Actions workflow' },
  { id: 'logging', label: 'Logging', description: 'Structured logging setup' },
  { id: 'env', label: 'Environment', description: '.env file management' },
];

const wizardSteps: Step[] = [
  { id: 1, title: 'Basics', description: 'Name & description' },
  { id: 2, title: 'Template', description: 'Choose language' },
  { id: 3, title: 'Config', description: 'Features & options' },
  { id: 4, title: 'Review', description: 'Confirm & create' },
];

function ProjectWizard({
  onComplete,
  onCancel,
  className,
  variant = 'default',
  initialConfig,
}: ProjectWizardProps): JSX.Element {
  const [currentStep, setCurrentStep] = React.useState(1);
  const [config, setConfig] = React.useState<ProjectConfig>({
    name: initialConfig?.name || '',
    description: initialConfig?.description || '',
    templateId: initialConfig?.templateId || '',
    features: initialConfig?.features || ['testing', 'linting'],
    dependencies: initialConfig?.dependencies || [],
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const selectedTemplate = defaultTemplates.find((t) => t.id === config.templateId);
  const isBrutal = variant === 'brutal';

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!config.name.trim()) {
        newErrors.name = 'Project name is required';
      } else if (!/^[a-zA-Z][a-zA-Z0-9-_]*$/.test(config.name)) {
        newErrors.name = 'Name must start with a letter and contain only letters, numbers, hyphens, and underscores';
      }
    }

    if (step === 2) {
      if (!config.templateId) {
        newErrors.template = 'Please select a template';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 4) {
        setCurrentStep(currentStep + 1);
      } else {
        onComplete(config);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const toggleFeature = (featureId: string) => {
    setConfig((prev) => ({
      ...prev,
      features: prev.features.includes(featureId)
        ? prev.features.filter((f) => f !== featureId)
        : [...prev.features, featureId],
    }));
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className={cn(
          'flex h-12 w-12 items-center justify-center rounded-xl',
          isBrutal ? 'bg-brutal-yellow border-4 border-brutal-black' : 'bg-neon-purple/10'
        )}>
          <DocumentTextIcon className={cn(
            'h-6 w-6',
            isBrutal ? 'text-brutal-black' : 'text-neon-purple'
          )} />
        </div>
        <div>
          <h2 className={cn(
            'text-xl font-heading font-bold',
            isBrutal && 'uppercase tracking-wide'
          )}>
            Project Details
          </h2>
          <p className="text-sm text-muted-foreground">
            Give your project a name and description
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">
            Project Name <span className="text-brutal-error">*</span>
          </label>
          <Input
            variant={isBrutal ? 'brutal' : 'default'}
            placeholder="my-awesome-project"
            value={config.name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setConfig((prev) => ({ ...prev, name: e.target.value }))
            }
            className={errors.name ? 'border-brutal-error' : ''}
          />
          {errors.name && (
            <p className="text-sm text-brutal-error mt-1">{errors.name}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Description
          </label>
          <Textarea
            variant={isBrutal ? 'brutal' : 'default'}
            placeholder="A brief description of your project..."
            value={config.description}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setConfig((prev) => ({ ...prev, description: e.target.value }))
            }
            rows={4}
          />
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className={cn(
          'flex h-12 w-12 items-center justify-center rounded-xl',
          isBrutal ? 'bg-brutal-yellow border-4 border-brutal-black' : 'bg-neon-purple/10'
        )}>
          <SparklesIcon className={cn(
            'h-6 w-6',
            isBrutal ? 'text-brutal-black' : 'text-neon-purple'
          )} />
        </div>
        <div>
          <h2 className={cn(
            'text-xl font-heading font-bold',
            isBrutal && 'uppercase tracking-wide'
          )}>
            Choose Template
          </h2>
          <p className="text-sm text-muted-foreground">
            Select a language and project template
          </p>
        </div>
      </div>

      {errors.template && (
        <p className="text-sm text-brutal-error">{errors.template}</p>
      )}

      <TemplateSelector
        templates={defaultTemplates}
        selectedTemplate={config.templateId}
        onSelect={(templateId) =>
          setConfig((prev) => ({ ...prev, templateId }))
        }
        variant={isBrutal ? 'brutal' : 'default'}
      />
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className={cn(
          'flex h-12 w-12 items-center justify-center rounded-xl',
          isBrutal ? 'bg-brutal-yellow border-4 border-brutal-black' : 'bg-neon-purple/10'
        )}>
          <Cog6ToothIcon className={cn(
            'h-6 w-6',
            isBrutal ? 'text-brutal-black' : 'text-neon-purple'
          )} />
        </div>
        <div>
          <h2 className={cn(
            'text-xl font-heading font-bold',
            isBrutal && 'uppercase tracking-wide'
          )}>
            Configuration
          </h2>
          <p className="text-sm text-muted-foreground">
            Select features to include in your project
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {featureOptions.map((feature) => {
          const isSelected = config.features.includes(feature.id);
          return (
            <button
              key={feature.id}
              type="button"
              onClick={() => toggleFeature(feature.id)}
              className={cn(
                'flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all duration-200',
                isBrutal
                  ? isSelected
                    ? 'border-brutal-black bg-brutal-yellow shadow-brutal-sm'
                    : 'border-brutal-black bg-white hover:bg-brutal-yellow/20'
                  : isSelected
                    ? 'border-neon-purple bg-neon-purple/10'
                    : 'border-muted-foreground/20 hover:border-neon-purple/50'
              )}
            >
              <div
                className={cn(
                  'flex h-5 w-5 items-center justify-center rounded border-2 mt-0.5 transition-colors',
                  isBrutal
                    ? isSelected
                      ? 'border-brutal-black bg-brutal-success text-white'
                      : 'border-brutal-black bg-white'
                    : isSelected
                      ? 'border-neon-purple bg-neon-purple text-white'
                      : 'border-muted-foreground/50'
                )}
              >
                {isSelected && <CheckIcon className="h-3 w-3" />}
              </div>
              <div>
                <p className={cn(
                  'font-medium',
                  isBrutal && 'font-bold uppercase text-sm'
                )}>
                  {feature.label}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {feature.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderStep4 = () => {
    const langConfig = selectedTemplate ? languageConfig[selectedTemplate.language] : null;

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <div className={cn(
            'flex h-12 w-12 items-center justify-center rounded-xl',
            isBrutal ? 'bg-brutal-yellow border-4 border-brutal-black' : 'bg-neon-purple/10'
          )}>
            <RocketLaunchIcon className={cn(
              'h-6 w-6',
              isBrutal ? 'text-brutal-black' : 'text-neon-purple'
            )} />
          </div>
          <div>
            <h2 className={cn(
              'text-xl font-heading font-bold',
              isBrutal && 'uppercase tracking-wide'
            )}>
              Review & Create
            </h2>
            <p className="text-sm text-muted-foreground">
              Review your project configuration
            </p>
          </div>
        </div>

        <Card variant={isBrutal ? 'brutal' : 'glass'} className="p-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wide">Project Name</p>
                <p className={cn(
                  'text-lg font-heading font-bold',
                  isBrutal && 'uppercase'
                )}>
                  {config.name || 'Untitled Project'}
                </p>
              </div>
              {selectedTemplate && langConfig && (
                <div
                  className={cn(
                    'flex items-center justify-center h-12 w-12 font-mono font-bold text-white',
                    langConfig.bgColor,
                    isBrutal ? 'border-4 border-brutal-black' : 'rounded-lg'
                  )}
                >
                  {langConfig.icon}
                </div>
              )}
            </div>

            {config.description && (
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wide">Description</p>
                <p className="text-sm mt-1">{config.description}</p>
              </div>
            )}

            <div className="pt-2 border-t border-border">
              <p className="text-sm text-muted-foreground uppercase tracking-wide mb-2">Template</p>
              {selectedTemplate ? (
                <div className="flex items-center gap-2">
                  <Badge variant={isBrutal ? 'brutal' : 'gradient'}>
                    {selectedTemplate.name}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    ({langConfig?.label})
                  </span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No template selected</p>
              )}
            </div>

            <div className="pt-2 border-t border-border">
              <p className="text-sm text-muted-foreground uppercase tracking-wide mb-2">Features</p>
              <div className="flex flex-wrap gap-2">
                {config.features.length > 0 ? (
                  config.features.map((featureId) => {
                    const feature = featureOptions.find((f) => f.id === featureId);
                    return (
                      <Badge key={featureId} variant={isBrutal ? 'brutal' : 'outline'}>
                        {feature?.label || featureId}
                      </Badge>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground">No features selected</p>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      default:
        return null;
    }
  };

  return (
    <div className={cn('flex flex-col', className)}>
      <div className="mb-8">
        <StepIndicator
          steps={wizardSteps}
          currentStep={currentStep}
          onStepClick={(step) => step < currentStep && setCurrentStep(step)}
          variant={isBrutal ? 'brutal' : 'default'}
        />
      </div>

      <Card
        variant={isBrutal ? 'brutal' : 'glass'}
        className={cn(
          'flex-1 p-6 md:p-8',
          isBrutal && 'dark:bg-brutal-black dark:text-brutal-white'
        )}
      >
        <CardContent className="p-0">
          {renderCurrentStep()}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between mt-6 gap-4">
        <div>
          {onCancel && (
            <Button
              variant={isBrutal ? 'brutal-outline' : 'outline'}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {currentStep > 1 && (
            <Button
              variant={isBrutal ? 'brutal-outline' : 'outline'}
              onClick={handleBack}
            >
              <ArrowLeftIcon className="h-4 w-4" />
              Back
            </Button>
          )}

          <Button
            variant={isBrutal ? 'brutal' : 'gradient'}
            onClick={handleNext}
          >
            {currentStep === 4 ? (
              <>
                <RocketLaunchIcon className="h-4 w-4" />
                Create Project
              </>
            ) : (
              <>
                Next
                <ArrowRightIcon className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

ProjectWizard.displayName = 'ProjectWizard';

export { ProjectWizard, defaultTemplates, featureOptions, wizardSteps };
