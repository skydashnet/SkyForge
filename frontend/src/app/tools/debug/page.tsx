"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import Link from "next/link"
import { TerminalWindow } from "@/components/terminal-window"
import { ArrowLeft, Code, PlayCircle } from "lucide-react"

export default function DebugModePage() {
  const router = useRouter()
  const [output, setOutput] = useState("")
  const [running, setRunning] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) router.push("/")
  }, [router])

  const handleStart = async () => {
    setRunning(true)
    setOutput("Starting debug mode...\n")
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/debug`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setOutput(data.data || "Debug output received")
      } else {
        setOutput(data.message || "Debug failed")
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Debug failed")
      setOutput("Error: Failed to start debug mode")
    }
    setRunning(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="border-[#ffcc00]/50 text-[#ffcc00] gap-2">
              <ArrowLeft size={16} /> BACK
            </Button>
          </Link>
          <div>
            <span className="text-xl font-bold glow tracking-wider">SKYFORGE</span>
            <div className="text-xs text-[#00ff41]/50">/ tools / debug</div>
          </div>
        </div>
        <Button onClick={handleStart} disabled={running} className="bg-[#ffcc00] text-black hover:bg-[#ffcc00]/80 gap-2">
          <PlayCircle size={18} /> {running ? "RUNNING..." : "START DEBUG (radiusd -X)"}
        </Button>
      </header>

      <TerminalWindow title="radiusd -X (debug mode)">
        <div className="h-[75vh] overflow-y-auto p-4 font-mono text-xs leading-relaxed">
          {output ? (
            <pre className="whitespace-pre-wrap text-[#ffcc00]">{output}</pre>
          ) : (
            <div className="text-[#888] flex items-center gap-2">
              <Code size={16} /> Click "START DEBUG" to run radiusd -X and capture output...
            </div>
          )}
        </div>
      </TerminalWindow>
    </div>
  )
}
