import { execFile } from 'node:child_process';
import { $ } from 'dax';
import { readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const home = homedir();
const developer = join(home, 'Developer');
const ignored = new Set(['.git', '.hg', '.svn', 'node_modules', '.venv', '.pnpm-store']);
const configDirs = new Set(['mise', '.mise']);

function configName(name, stem) {
  return name.startsWith(stem + '.') && name.endsWith('.toml') && !name.includes('..');
}

export function label(path) {
  const suffix = relative(home, path);
  if (suffix === '..' || suffix.startsWith('..' + sep)) return path;
  return suffix ? `~/${suffix}` : '~';
}

function configRoot(path, tracked = false) {
  const name = basename(path);
  const parent = dirname(path);
  const folder = basename(parent);
  if (folder === 'conf.d' && name.endsWith('.toml')) {
    const container = dirname(parent);
    if (configDirs.has(basename(container))) {
      return configRoot(join(container, 'config.toml'));
    }
  }
  if (configDirs.has(folder) && configName(name, 'config')) {
    const outer = dirname(parent);
    return basename(outer) === '.config' ? dirname(outer) : outer;
  }
  const miseConfig = configName(name, 'mise') || configName(name, '.mise');
  if (parent === join(home, '.config/mise') && miseConfig) return home;
  if (miseConfig && folder === '.config') return dirname(parent);
  if (tracked || miseConfig || name === '.tool-versions') return parent;
}

function taskRoot(path) {
  const parent = dirname(path);
  if (['.mise-tasks', 'mise-tasks'].includes(basename(path))) return parent;
  if (basename(path) === 'tasks' && configDirs.has(basename(parent))) {
    const outer = dirname(parent);
    return basename(outer) === '.config' ? dirname(outer) : outer;
  }
}

async function metadata(args, cwd, signal) {
  const result = await exec('mise', args, {
    cwd, signal, maxBuffer: 32 * 1024 * 1024, timeout: 60000,
    env: { ...process.env, NO_COLOR: '1' }
  });
  return result.stdout;
}

export async function projects(signal) {
  const roots = new Set();
  const warnings = [];
  const skipped = [];
  async function tracked() {
    const output = await metadata(['config', 'ls', '--tracked-configs'], home, signal);
    for (const path of output.split('\n')) {
      if (!isAbsolute(path) || !path.startsWith(home + sep)) continue;
      if ((await stat(path).catch(() => null))?.isFile()) roots.add(configRoot(path, true));
    }
  }

  async function scan() {
    const pending = [home];
    async function visit(dir) {
      signal.throwIfAborted();
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch (error) {
        if (error.code !== 'ENOENT') skipped.push({ path: dir, code: error.code ?? 'UNKNOWN' });

        return;
      }
      const deep = dir === developer || dir.startsWith(developer + sep);
      for (const entry of entries) {
        const path = join(dir, entry.name);
        if (entry.isFile() || entry.isSymbolicLink()) {
          const root = configRoot(path);
          if (root && (entry.isFile() || (await stat(path).catch(() => null))?.isFile())) roots.add(root);
          continue;
        }
        if (!entry.isDirectory() || ignored.has(entry.name)) continue;
        const root = taskRoot(path);
        if (root) roots.add(root);
        if (deep || dir === home || entry.name === '.config' || configDirs.has(entry.name) ||
            (entry.name === 'conf.d' && configDirs.has(basename(dir)))) pending.push(path);
      }
    }
    while (pending.length) await Promise.all(pending.splice(-24).map(visit));
  }

  await Promise.all([scan(), tracked().catch(error => warnings.push(`Tracked configs: ${error.message}`))]);
  return {
    options: [...roots].sort().map(path => ({ name: label(path), value: path })),
    skipped: skipped.sort((left, right) => left.path.localeCompare(right.path)),
    warning: warnings.join(' ')
  };
}

async function listTasks(directory, signal) {
  const json = await metadata(['tasks', 'ls', '--include-global', '--json'], directory, signal);
  return JSON.parse(json);
}

function definition(task, directory) {
  return JSON.stringify([task.name, task.global, ...[task.source, ...(task.config_sources ?? [])]
    .map(path => resolve(directory, path))]);
}

export async function tasks(project, signal) {
  const entries = await listTasks(project, signal);
  const groups = { Project: [], Inherited: [], Global: [] };
  const external = entries.filter(task => !task.global && ![task.source, ...(task.config_sources ?? [])]
    .some(path => resolve(project, path).startsWith(project + sep)));
  const inherited = new Set();
  if (external.length && dirname(project) !== project) {
    const parent = dirname(project);
    for (const task of await listTasks(parent, signal)) inherited.add(definition(task, parent));
  }
  for (const entry of entries) {
    const { name, description, source, global } = entry;
    const path = resolve(project, source);
    const group = global ? 'Global' : inherited.has(definition(entry, project)) ? 'Inherited' : 'Project';
    const origin = group === 'Project' && path.startsWith(project + sep) ? '' : label(path);
    groups[group].push({ name, terminal: entry.interactive || entry.raw, description: [description, origin].filter(Boolean).join(' · ') });
  }
  return groups;
}

const priorityPrefixes = ['start', 'stop', 'reload', 'setup'];

function priority(name) {
  const index = priorityPrefixes.findIndex(prefix => name.startsWith(prefix));
  return index < 0 ? priorityPrefixes.length : index;
}

export function familyOptions(tasks, prefix) {
  const folders = new Map();
  const leaves = [];
  for (const task of tasks) {
    if (!task.name.startsWith(prefix)) continue;
    const suffix = task.name.slice(prefix.length);
    const split = suffix.indexOf(':');
    if (split < 0) {
      leaves.push({ ...task, value: task.name });
    } else {
      const family = prefix + suffix.slice(0, split + 1);
      folders.set(family, (folders.get(family) ?? 0) + 1);
    }
  }
  const options = [...folders].map(([family, count]) => ({
    name: `▸ ${family}* (${count})`, description: 'Enter to open', family
  })).concat(leaves);
  return options.sort((a, b) => {
    const left = (a.family ?? a.value).slice(prefix.length);
    const right = (b.family ?? b.value).slice(prefix.length);
    return priority(left) - priority(right) || left.localeCompare(right);
  });
}

export async function runTask(project, name, args, terminal, signal, append) {
  const command = $`mise run --raw ${name} ${args}`.cwd(project).noThrow().signal(signal);
  function output() {
    const decoder = new TextDecoder();
    return new WritableStream({
      write(bytes) { append(decoder.decode(bytes, { stream: true })); },
      close() { append(decoder.decode()); }
    });
  }
  let taskCommand = command;
  if (terminal) {
    taskCommand = command.stdin('inherit').stdout('inherit').stderr('inherit');
  } else {
    taskCommand = command.stdin('null').stdout(output()).stderr(output());
    if (process.env.FORCE_COLOR === undefined && !process.env.NO_COLOR && process.env.TERM !== 'dumb') {
      const depth = process.stdout.getColorDepth?.() ?? 1;
      const colorLevel = depth >= 24 ? 3 : depth >= 8 ? 2 : depth >= 4 ? 1 : 0;
      taskCommand = taskCommand.env('FORCE_COLOR', String(colorLevel));
    }
  }
  const result = await taskCommand;
  return result.code;
}
