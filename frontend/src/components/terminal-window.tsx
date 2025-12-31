"use client"

import { ReactNode } from "react"

interface TerminalWindowProps {
  title?: string
  children: ReactNode
  className?: string
}

export function TerminalWindow({ title = "Terminal", children, className = "" }: TerminalWindowProps) {
  return (
    <div className={`rounded-lg overflow-hidden border border-[#00ff41]/30 ${className}`}>
      <div className="bg-[#1a1a1a] px-4 py-2 flex items-center gap-3 border-b border-[#00ff41]/20">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-110 cursor-pointer transition-all" />
          <div className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-110 cursor-pointer transition-all" />
          <div className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-110 cursor-pointer transition-all" />
        </div>
        <div className="flex-1 text-center text-sm text-[#888] font-mono">
          {title}
        </div>
        <div className="w-14" />
      </div>
      <div className="bg-[#0a0a0a]">
        {children}
      </div>
    </div>
  )
}
