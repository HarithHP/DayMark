import React, { useState } from 'react';
import { FolderKanban, Plus, Pencil, Trash2, Tag, Calendar, KeyRound } from 'lucide-react';
import { useDayMarkStore } from '../../store/useDayMarkStore';
import type { Project, ProjectStatus, ProjectType } from '../../types';
import { Badge, Button, GlassCard, Input, Modal, TextArea } from '../../components/ui/Primitives';

const PRESET_COLORS = ['#6366F1', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#EF4444'];

export function ProjectsView() {
  const projectTypes = useDayMarkStore((s) => s.projectTypes);
  const saveProjectTypes = useDayMarkStore((s) => s.saveProjectTypes);
  const projects = useDayMarkStore((s) => s.projects);
  const saveProjects = useDayMarkStore((s) => s.saveProjects);
  const vaultCredentials = useDayMarkStore((s) => s.vaultCredentials);
  const vaultFilesIndex = useDayMarkStore((s) => s.vaultFilesIndex);
  const setActiveTab = useDayMarkStore((s) => s.setActiveTab);

  // Project Type Modal
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<ProjectType | null>(null);
  const [typeName, setTypeName] = useState('');
  const [typeColor, setTypeColor] = useState(PRESET_COLORS[0]);

  // Project Modal
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<Project | null>(null);
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTypeId, setProjTypeId] = useState('');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('Active');
  const [projDeadline, setProjDeadline] = useState('');

  const openTypeModal = (pt?: ProjectType) => {
    setEditingType(pt ?? null);
    setTypeName(pt?.name ?? '');
    setTypeColor(pt?.color ?? PRESET_COLORS[0]);
    setTypeModalOpen(true);
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeName.trim()) return;
    if (editingType) {
      await saveProjectTypes(
        projectTypes.map((t) =>
          t.id === editingType.id ? { ...t, name: typeName.trim(), color: typeColor } : t
        )
      );
    } else {
      await saveProjectTypes([
        ...projectTypes,
        {
          id: crypto.randomUUID(),
          name: typeName.trim(),
          color: typeColor,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
    setTypeModalOpen(false);
  };

  const handleDeleteType = async (id: string) => {
    await saveProjectTypes(projectTypes.filter((t) => t.id !== id));
  };

  const openProjModal = (p?: Project) => {
    setEditingProj(p ?? null);
    setProjName(p?.name ?? '');
    setProjDesc(p?.description ?? '');
    setProjTypeId(p?.typeId ?? projectTypes[0]?.id ?? '');
    setProjStatus(p?.status ?? 'Active');
    setProjDeadline(p?.targetDeadline ?? '');
    setProjModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    const now = new Date().toISOString();
    if (editingProj) {
      await saveProjects(
        projects.map((p) =>
          p.id === editingProj.id
            ? {
                ...p,
                name: projName.trim(),
                description: projDesc.trim(),
                typeId: projTypeId,
                status: projStatus,
                targetDeadline: projDeadline || undefined,
                updatedAt: now,
              }
            : p
        )
      );
    } else {
      await saveProjects([
        {
          id: crypto.randomUUID(),
          name: projName.trim(),
          description: projDesc.trim(),
          typeId: projTypeId || projectTypes[0]?.id || '',
          status: projStatus,
          targetDeadline: projDeadline || undefined,
          createdAt: now,
          updatedAt: now,
        },
        ...projects,
      ]);
    }
    setProjModalOpen(false);
  };

  const handleDeleteProject = async (id: string) => {
    await saveProjects(projects.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-6 overflow-y-auto pr-1">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--dm-border)]">
        <div>
          <h1 className="text-2xl font-bold">Projects &amp; Categories</h1>
          <p className="text-xs text-[var(--dm-ink-muted)]">
            Organize Personal, Office, Family, and Side Hustle initiatives with linked vault items.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => openTypeModal()}>
            <Tag className="w-3.5 h-3.5" /> New Category
          </Button>
          <Button variant="gold" size="sm" onClick={() => openProjModal()}>
            <Plus className="w-4 h-4" /> New Project
          </Button>
        </div>
      </div>

      {/* Project Types Strip */}
      <GlassCard className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--dm-ink-muted)]">
          Project Types
        </p>
        <div className="flex flex-wrap gap-2">
          {projectTypes.map((pt) => (
            <div
              key={pt.id}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-1 text-xs"
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pt.color }} />
              <span className="font-medium">{pt.name}</span>
              <button
                onClick={() => openTypeModal(pt)}
                className="text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                onClick={() => void handleDeleteType(pt.id)}
                className="text-[var(--dm-ink-muted)] hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <GlassCard className="text-center py-10 space-y-2">
          <FolderKanban className="w-8 h-8 text-[#C9A46A] mx-auto" />
          <p className="font-serif-book text-xl font-semibold">No Projects Yet</p>
          <p className="text-xs text-[var(--dm-ink-muted)]">
            Create your first project to track daily progress and attach encrypted credentials.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => {
            const pType = projectTypes.find((t) => t.id === p.typeId);
            const linkedCreds = vaultCredentials.filter((c) => c.projectId === p.id).length;
            const linkedFiles = vaultFilesIndex.filter((f) => f.projectId === p.id).length;
            const statusColor =
              p.status === 'Active'
                ? '#10B981'
                : p.status === 'On Hold'
                  ? '#F59E0B'
                  : '#64748B';

            return (
              <GlassCard key={p.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {pType && <Badge color={pType.color}>{pType.name}</Badge>}
                        <Badge color={statusColor}>{p.status}</Badge>
                      </div>
                      <h3 className="text-lg font-bold">{p.name}</h3>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openProjModal(p)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[var(--dm-ink-muted)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => void handleDeleteProject(p.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--dm-ink-muted)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {p.description && (
                    <p className="text-xs text-[var(--dm-ink-muted)]">{p.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--dm-border)] text-xs text-[var(--dm-ink-muted)]">
                  <div className="flex items-center gap-3">
                    {p.targetDeadline && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#C9A46A]" />
                        {p.targetDeadline}
                      </span>
                    )}
                    <button
                      onClick={() => setActiveTab('vault')}
                      className="inline-flex items-center gap-1 hover:text-[#C9A46A] cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {linkedCreds} creds • {linkedFiles} files
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Project Type Modal */}
      <Modal
        open={typeModalOpen}
        onClose={() => setTypeModalOpen(false)}
        title={editingType ? 'Edit Category' : 'New Project Category'}
      >
        <form onSubmit={handleSaveType} className="space-y-4">
          <Input
            label="Category Name"
            required
            value={typeName}
            onChange={(e) => setTypeName(e.target.value)}
            placeholder="e.g., Freelance, Health, Research"
          />
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)] block mb-2">
              Badge Color
            </label>
            <div className="flex gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTypeColor(c)}
                  className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                    typeColor === c ? 'ring-2 ring-offset-2 ring-[#C9A46A] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setTypeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Save Category
            </Button>
          </div>
        </form>
      </Modal>

      {/* Project Modal */}
      <Modal
        open={projModalOpen}
        onClose={() => setProjModalOpen(false)}
        title={editingProj ? 'Edit Project' : 'New Project'}
      >
        <form onSubmit={handleSaveProject} className="space-y-3">
          <Input
            label="Project Name"
            required
            value={projName}
            onChange={(e) => setProjName(e.target.value)}
            placeholder="DayMark Core"
          />
          <TextArea
            label="Description"
            rows={3}
            value={projDesc}
            onChange={(e) => setProjDesc(e.target.value)}
            placeholder="Scope, goals, and key deliverables..."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Category
              </label>
              <select
                value={projTypeId}
                onChange={(e) => setProjTypeId(e.target.value)}
                className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-sm"
              >
                {projectTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
                Status
              </label>
              <select
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                className="rounded-xl border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 text-sm"
              >
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
          <Input
            label="Target Deadline (Optional)"
            type="date"
            value={projDeadline}
            onChange={(e) => setProjDeadline(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setProjModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Save Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
