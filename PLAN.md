# Mise task browser

The workspace starts empty. Follow the [basic OpenTUI Svelte example](https://github.com/paoloricciuti/opentui-svelte/tree/main/examples/basic) for rendering and keyboard input, and its `basic:node` launcher for Node 26 startup.

1. Check mise's CLI help and source for tracked configuration paths, task listing fields and working-directory selection.
2. Verify the execution boundary by inspecting the command arguments and keyboard handlers. Leave installation, startup, project checks and task execution to the user.
3. Combine existing tracked configurations under the home directory with filesystem discovery at home and recursively under Developer. Show one entry per project root.
4. Open a project's task list on demand. Give an explicitly selected task the terminal for interactive input and output, then return to the list with its exit status.
