"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import Link from "next/link"
import { TerminalWindow } from "@/components/terminal-window"

export default function SiteDetailPage() {
  const router = useRouter()
  const params = useParams()
  const name = params.name as string
  const [content, setContent] = useState("")
  const [path, setPath] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchSite()
  }, [router, name])

  const fetchSite = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/config/sites/${name}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setContent(data.data.content)
        setPath(data.data.path)
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to fetch site")
    }
    setLoading(false)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/config/sites/${name}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify({ content }),
      })
      const data = await res.json()
      if (data.status === "success") {
        toast.success("[OK] Site saved")
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to save")
    }
    setSaving(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div>
          <Link href="/dashboard" className="text-2xl font-bold glow tracking-wider hover:opacity-80">SKYFORGE</Link>
          <div className="text-xs text-[#00ff41]/50">
            / config / <Link href="/config/sites" className="hover:underline">sites-enabled</Link> / {name}
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchSite} variant="outline" size="sm" className="border-[#00d4ff]/50 text-[#00d4ff]">RELOAD</Button>
          <Button onClick={handleSave} disabled={saving} size="sm" className="bg-[#00ff41] text-[#0a0a0a]">{saving ? "SAVING..." : "SAVE"}</Button>
        </div>
      </header>

      <TerminalWindow title={path || name}>
        {loading ? (
          <div className="p-8 text-center text-[#00ff41]/50">Loading...</div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-[70vh] p-4 bg-transparent text-[#00ff41] font-mono text-sm resize-none focus:outline-none leading-relaxed"
            spellCheck={false}
          />
        )}
      </TerminalWindow>
    </div>
  )
}
