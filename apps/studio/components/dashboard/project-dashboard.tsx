import * as React from 'react';
import { useState, useMemo } from 'react';
import { PlusIcon, FolderOpenIcon } from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { ProjectCard, type Project, type ProjectStatus, type ProjectLanguage } from './project-card';
import { ProjectFilters, type StatusFilter, type SortOption } from './project-filters';

interface ProjectDashboardProps {
  projects: Project[];
  onViewProject?: (project: Project) => void;
  onEditProject?: (project: Project) => void;
  onDeleteProject?: (project: Project) => void;
  onDeployProject?: (project: Project) => void;
  onCreateProject?: () => void;
  className?: string;
}

function sortProjects(projects: Project[], sortOption: SortOption): Project[] {
  return [...projects].sort((a, b) => {
    switch (sortOption) {
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      case 'date-asc':
        return a.createdAt.getTime() - b.createdAt.getTime();
      case 'date-desc':
        return b.createdAt.getTime() - a.createdAt.getTime();
      case 'language':
        return a.language.localeCompare(b.language);
      default:
        return 0;
    }
  });
}

function filterProjects(
  projects: Project[],
  search: string,
  statusFilter: StatusFilter
): Project[] {
  return projects.filter((project) => {
    const matchesSearch =
      search === '' ||
      project.name.toLowerCase().includes(search.toLowerCase()) ||
      project.description.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || project.status === statusFilter;

    return matchesSearch && matchesStatus;
  });
}

export function ProjectDashboard({
  projects,
  onViewProject,
  onEditProject,
  onDeleteProject,
  onDeployProject,
  onCreateProject,
  className,
}: ProjectDashboardProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('date-desc');

  const filteredProjects = useMemo(() => {
    const filtered = filterProjects(projects, search, statusFilter);
    return sortProjects(filtered, sortOption);
  }, [projects, search, statusFilter, sortOption]);

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setSortOption('date-desc');
  };

  return (
    <div className={cn('space-y-6', className)}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-heading font-black">
            <span className="text-foreground">Your </span>
            <span className="text-gradient">Projects</span>
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage and deploy your AI-generated projects
          </p>
        </div>
        <Button
          variant="brutal"
          size="lg"
          onClick={onCreateProject}
          className="bg-neon-purple text-white border-brutal-black hover:bg-neon-purple/90"
        >
          <PlusIcon className="h-5 w-5" />
          New Project
        </Button>
      </div>

      <ProjectFilters
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sortOption={sortOption}
        onSortChange={setSortOption}
        totalCount={projects.length}
        filteredCount={filteredProjects.length}
        onClearFilters={handleClearFilters}
      />

      {filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="p-4 rounded-none bg-muted/50 border-4 border-dashed border-muted-foreground/30 mb-4">
            <FolderOpenIcon className="h-12 w-12 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-heading font-bold text-foreground mb-2">
            No projects found
          </h3>
          <p className="text-muted-foreground text-center max-w-md mb-6">
            {projects.length === 0
              ? "You haven't created any projects yet. Start by creating your first AI-powered project!"
              : 'No projects match your current filters. Try adjusting your search or filter criteria.'}
          </p>
          {projects.length === 0 && (
            <Button
              variant="brutal"
              onClick={onCreateProject}
              className="bg-brutal-yellow text-brutal-black"
            >
              <PlusIcon className="h-5 w-5" />
              Create Your First Project
            </Button>
          )}
          {projects.length > 0 && (
            <Button variant="brutal-outline" onClick={handleClearFilters}>
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onView={onViewProject}
              onEdit={onEditProject}
              onDelete={onDeleteProject}
              onDeploy={onDeployProject}
            />
          ))}
        </div>
      )}
    </div>
  );
}

ProjectDashboard.displayName = 'ProjectDashboard';

export type { Project, ProjectStatus, ProjectLanguage };
