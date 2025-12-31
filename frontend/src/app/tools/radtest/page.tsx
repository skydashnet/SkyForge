"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import Link from "next/link"
import { TerminalWindow } from "@/components/terminal-window"
import { ArrowLeft, PlayCircle, HelpCircle } from "lucide-react"

export default function RadTestPage() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [nasIp, setNasIp] = useState("127.0.0.1")
  const [nasPort, setNasPort] = useState("1812")
  const [secret, setSecret] = useState("testing123")
  const [result, setResult] = useState("")
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) router.push("/")
  }, [router])

  const handleTest = async () => {
    if (!username || !password) {
      toast.error("[ERR] Username and password required")
      return
    }
    setTesting(true)
    setResult("")
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/radtest`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify({ username, password, nas_ip: nasIp, nas_port: nasPort, secret }),
      })
      const data = await res.json()
      if (data.status === "success") {
        setResult(data.data || "Test completed")
        if (data.data?.includes("Access-Accept")) {
          toast.success("[OK] Access-Accept received")
        } else if (data.data?.includes("Access-Reject")) {
          toast.error("[ERR] Access-Reject received")
        }
      } else {
        setResult(data.message || "Test failed")
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Test failed")
    }
    setTesting(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center gap-3 mb-6">
        <Link href="/dashboard">
          <Button variant="outline" size="sm" className="border-[#ff00ff]/50 text-[#ff00ff] gap-2">
            <ArrowLeft size={16} /> BACK
          </Button>
        </Link>
        <div>
          <span className="text-xl font-bold glow tracking-wider">SKYFORGE</span>
          <div className="text-xs text-[#00ff41]/50">/ tools / radtest</div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-[#0f0f0f]/80 border-[#ff00ff]/30">
          <CardHeader>
            <CardTitle className="text-[#ff00ff] flex items-center gap-2">
              <HelpCircle size={20} /> RADTEST
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-[#ff00ff]/70">USERNAME</Label>
                <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="testuser" className="bg-[#0a0a0a] border-[#ff00ff]/30 text-[#ff00ff] font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-[#ff00ff]/70">PASSWORD</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" className="bg-[#0a0a0a] border-[#ff00ff]/30 text-[#ff00ff] font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-[#ff00ff]/70">NAS IP</Label>
                <Input value={nasIp} onChange={(e) => setNasIp(e.target.value)} className="bg-[#0a0a0a] border-[#ff00ff]/30 text-[#ff00ff] font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-[#ff00ff]/70">PORT</Label>
                <Input value={nasPort} onChange={(e) => setNasPort(e.target.value)} className="bg-[#0a0a0a] border-[#ff00ff]/30 text-[#ff00ff] font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-[#ff00ff]/70">SECRET</Label>
                <Input value={secret} onChange={(e) => setSecret(e.target.value)} className="bg-[#0a0a0a] border-[#ff00ff]/30 text-[#ff00ff] font-mono" />
              </div>
            </div>
            <Button onClick={handleTest} disabled={testing} className="w-full bg-[#ff00ff] text-black hover:bg-[#ff00ff]/80 gap-2">
              <PlayCircle size={18} /> {testing ? "TESTING..." : "RUN RADTEST"}
            </Button>
          </CardContent>
        </Card>

        <TerminalWindow title="radtest output">
          <div className="h-[400px] overflow-y-auto p-4 font-mono text-xs">
            {result ? (
              <pre className={`whitespace-pre-wrap ${result.includes("Access-Accept") ? "text-[#00ff41]" : result.includes("Access-Reject") ? "text-[#ff3333]" : "text-[#888]"}`}>
                {result}
              </pre>
            ) : (
              <div className="text-[#888]">Run a test to see results...</div>
            )}
          </div>
        </TerminalWindow>
      </div>
    </div>
  )
}
