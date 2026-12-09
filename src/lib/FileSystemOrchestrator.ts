export interface Artifact {
  id: string;
  filename: string;
  content: string;
  language?: string;
  status?: 'staged' | 'committed' | 'syncing';
}

export class FileSystemOrchestrator {
  private projectRoot: string;
  private artifacts: Map<string, Artifact> = new Map();

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
  }

  public setProjectRoot(root: string) {
    this.projectRoot = root;
  }

  public stageArtifact(artifact: Artifact) {
    this.artifacts.set(artifact.id, { ...artifact, status: 'staged' });
  }

  public getArtifacts(): Artifact[] {
    return Array.from(this.artifacts.values());
  }

  public async commitAll(): Promise<{ success: boolean; results: any[] }> {
    if (!this.projectRoot) {
      throw new Error('Project root not set');
    }

    const staged = this.getArtifacts().filter(a => a.status === 'staged');
    const results = [];

    for (const artifact of staged) {
      this.artifacts.set(artifact.id, { ...artifact, status: 'syncing' });
      try {
        const res = await fetch('/api/project/write-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project: this.projectRoot,
            filePath: artifact.filename,
            content: artifact.content
          })
        });

        const data = await res.json();
        if (data.success) {
          this.artifacts.set(artifact.id, { ...artifact, status: 'committed' });
          results.push({ id: artifact.id, success: true, path: data.path });
        } else {
          this.artifacts.set(artifact.id, { ...artifact, status: 'staged' });
          results.push({ id: artifact.id, success: false, error: data.error });
        }
      } catch (err: any) {
        this.artifacts.set(artifact.id, { ...artifact, status: 'staged' });
        results.push({ id: artifact.id, success: false, error: err.message });
      }
    }

    return { success: results.every(r => r.success), results };
  }

  public async commitArtifact(id: string): Promise<any> {
    const artifact = this.artifacts.get(id);
    if (!artifact) return { success: false, error: 'Artifact not found' };

    this.artifacts.set(artifact.id, { ...artifact, status: 'syncing' });
    try {
      const res = await fetch('/api/project/write-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: this.projectRoot,
          filePath: artifact.filename,
          content: artifact.content
        })
      });

      const data = await res.json();
      if (data.success) {
        this.artifacts.set(artifact.id, { ...artifact, status: 'committed' });
        return { success: true, path: data.path };
      } else {
        this.artifacts.set(artifact.id, { ...artifact, status: 'staged' });
        return { success: false, error: data.error };
      }
    } catch (err: any) {
      this.artifacts.set(artifact.id, { ...artifact, status: 'staged' });
      return { success: false, error: err.message };
    }
  }

  public watchProject(onEvent: (data: { event: string; path: string; timestamp: number }) => void): () => void {
    if (!this.projectRoot) return () => {};

    const url = `/api/project/watch?project=${encodeURIComponent(this.projectRoot)}`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onEvent(data);
      } catch (err) {
        console.error('Error parsing watcher event:', err);
      }
    };

    eventSource.onerror = (err) => {
      console.error('EventSource error:', err);
    };

    return () => {
      eventSource.close();
    };
  }

  public async getDependencyMap(): Promise<{ dependencyMap: Record<string, string[]>; reverseMap: Record<string, string[]> } | null> {
    if (!this.projectRoot) return null;
    try {
      const res = await fetch(`/api/project/dependency-map?project=${encodeURIComponent(this.projectRoot)}`);
      const data = await res.json();
      if (data.success) {
        return { dependencyMap: data.dependencyMap, reverseMap: data.reverseMap };
      }
      return null;
    } catch (err) {
      console.error('Error fetching dependency map:', err);
      return null;
    }
  }

  public static async scaffold(name: string, stack: string, boilerplate: boolean): Promise<string | null> {
    try {
      const res = await fetch('/api/project/scaffold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, stack, boilerplate })
      });
      const data = await res.json();
      return data.success ? data.project : null;
    } catch (err) {
      console.error('Scaffolding failed:', err);
      return null;
    }
  }
}
