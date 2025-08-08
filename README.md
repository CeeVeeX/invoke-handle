# invoke-handle

[![NPM version](https://img.shields.io/npm/v/invoke-handle?color=a1b858&label=)](https://www.npmjs.com/package/invoke-handle)
[![Docs](https://img.shields.io/badge/docs-green)](https://www.jsdocs.io/package/invoke-handle)

A simple, type-safe IPC layer for Node.js child_process, replicating Electron’s ipcMain.handle and ipcRenderer.invoke.

## Installation

```bash
npm install invoke-handle
```

## Usage
Define the channel types for the main process and child processes
```typescript
// channels.ts
export interface MainChannels {
  sum: (a: number, b: number) => number
}

export interface ChildChannels {
  hello: (name: string) => string
}
```
Define the main process handler
```typescript
// main.ts
import { fork } from 'node:child_process'
import path from 'node:path'
import { createIpc } from './ipc'
import type { ChildChannels, MainChannels } from './channels'

const child = fork(path.join(__dirname, 'child.js'))

// 主进程的 ipc，可以调用子进程方法（ChildChannels）
const ipcMain = createIpc<ChildChannels>(child)

// 注册主进程方法（MainChannels）
const mainHandlers = createIpc<MainChannels>(child)
mainHandlers.handle('sum', (a, b) => a + b)

;(async () => {
  const greeting = await ipcMain.invoke('hello', 'Alice')
  console.log('Main got:', greeting) // Hello, Alice!
})()
```

Define the child process handler
```typescript
// child.ts
import { createIpc } from './ipc'
import type { ChildChannels, MainChannels } from './channels'

// 子进程的 ipc，可以调用主进程方法（MainChannels）
const ipcRenderer = createIpc<MainChannels>(process)

// 注册子进程方法（ChildChannels）
const childHandlers = createIpc<ChildChannels>(process)
childHandlers.handle('hello', name => `Hello, ${name}!`)

;(async () => {
  const result = await ipcRenderer.invoke('sum', 5, 7)
  console.log('Child got:', result) // 12
})()
```

## License

[MIT](./LICENSE) License © 2025-PRESENT [Cee Vee X](https://github.com/ceeveex)
