"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { toast } from "sonner"

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) {
      toast.error("[ERR] Username and password required")
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      
      if (data.status === "success") {
        localStorage.setItem("token", data.data.token)
        localStorage.setItem("user", JSON.stringify(data.data.user))
        toast.success("[OK] Access granted")
        router.push("/dashboard")
      } else {
        toast.error(`[ERR] ${data.message || "Access denied"}`)
      }
    } catch {
      toast.error("[ERR] Connection failed")
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 scanline pointer-events-none opacity-30" />
      
      <div className="absolute top-8 left-8 text-xs text-[#00ff41]/50 font-mono">
        <div>SYS_INIT...</div>
        <div>LOADING_MODULES...</div>
        <div>AUTH_REQUIRED</div>
      </div>

      <Card className="w-full max-w-md bg-[#0f0f0f]/90 border border-[#00ff41]/30 backdrop-blur">
        <CardHeader className="text-center space-y-4 pb-2">
          <div className="text-4xl font-bold tracking-wider glow">SKYFORGE</div>
          <div className="text-xs text-[#00ff41]/60 tracking-widest">FREERADIUS CONFIG MANAGER</div>
          <div className="h-px bg-gradient-to-r from-transparent via-[#00ff41]/50 to-transparent" />
        </CardHeader>
        
        <CardContent className="pt-6">
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-xs tracking-wider text-[#00ff41]/80">USERNAME</Label>
              <Input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="bg-[#0a0a0a] border-[#00ff41]/30 focus:border-[#00ff41] focus:ring-[#00ff41]/20 text-[#00ff41] placeholder:text-[#00ff41]/30 font-mono"
                placeholder="Enter username..."
                autoComplete="off"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs tracking-wider text-[#00ff41]/80">PASSWORD</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-[#0a0a0a] border-[#00ff41]/30 focus:border-[#00ff41] focus:ring-[#00ff41]/20 text-[#00ff41] placeholder:text-[#00ff41]/30 font-mono"
                placeholder="Enter password..."
              />
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#00ff41] text-[#0a0a0a] hover:bg-[#00ff41]/80 font-bold tracking-wider transition-all duration-200 hover:shadow-[0_0_20px_rgba(0,255,65,0.5)]"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="terminal-cursor">_</span> AUTHENTICATING...
                </span>
              ) : (
                "ACCESS SYSTEM"
              )}
            </Button>
          </form>

          <div className="mt-8 text-center text-xs text-[#00ff41]/40">
            <div className="mb-2">Default: admin / admin123</div>
            <div>v1.0.0</div>
          </div>
        </CardContent>
      </Card>

      <div className="absolute bottom-8 right-8 text-xs text-[#00ff41]/30 font-mono text-right">
        <div>SECURE_CONNECTION</div>
        <div>TLS_1.3_ENABLED</div>
      </div>
    </div>
  )
}
