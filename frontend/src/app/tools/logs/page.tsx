"use client"

import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { TerminalWindow } from "@/components/terminal-window"
import { ArrowLeft, RefreshCw, Pause, Play } from "lucide-react"

export default function LiveLogsPage() {
  const router = useRouter()
  const [logs, setLogs] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)
  const logsRef = useRef<HTMLDivElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchLogs()
    intervalRef.current = setInterval(fetchLogs, 3000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [router])

  useEffect(() => {
    if (autoScroll && logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight
    }
  }, [logs, autoScroll])

  const fetchLogs = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/service/logs`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success" && data.data) {
        setLogs(data.data.split("\n"))
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="border-[#00ff41]/50 text-[#00ff41] gap-2">
              <ArrowLeft size={16} /> BACK
            </Button>
          </Link>
          <div>
            <span className="text-xl font-bold glow tracking-wider">SKYFORGE</span>
            <div className="text-xs text-[#00ff41]/50">/ tools / live-logs</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setAutoScroll(!autoScroll)} variant="outline" size="sm" className={`gap-2 ${autoScroll ? "border-[#00ff41] text-[#00ff41]" : "border-[#888] text-[#888]"}`}>
            {autoScroll ? <><Pause size={16} /> AUTO-SCROLL ON</> : <><Play size={16} /> AUTO-SCROLL OFF</>}
          </Button>
          <Button onClick={fetchLogs} variant="outline" size="sm" className="border-[#00d4ff]/50 text-[#00d4ff] gap-2">
            <RefreshCw size={16} /> REFRESH
          </Button>
        </div>
      </header>

      <TerminalWindow title="journalctl -u freeradius -n 100">
        <div ref={logsRef} className="h-[75vh] overflow-y-auto p-4 font-mono text-xs leading-relaxed">
          {loading ? (
            <div className="text-[#00ff41]/50">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="text-[#888]">No logs available</div>
          ) : (
            logs.map((line, i) => (
              <div key={i} className={`${line.includes("error") || line.includes("Error") ? "text-[#ff3333]" : line.includes("warning") || line.includes("Warning") ? "text-[#ffcc00]" : "text-[#00ff41]"}`}>
                {line}
              </div>
            ))
          )}
        </div>
      </TerminalWindow>
    </div>
  )
}
