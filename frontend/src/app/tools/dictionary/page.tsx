"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { ArrowLeft, BookOpen, Search } from "lucide-react"

interface Attribute {
  name: string
  type: string
  value: string
}

export default function DictionaryPage() {
  const router = useRouter()
  const [attributes, setAttributes] = useState<Attribute[]>([])
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchDict()
  }, [router])

  const fetchDict = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/dictionary`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setAttributes(data.data || [])
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  const filtered = attributes.filter(a => 
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.type.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="border-[#00d4ff]/50 text-[#00d4ff] gap-2">
              <ArrowLeft size={16} /> BACK
            </Button>
          </Link>
          <div>
            <span className="text-xl font-bold glow tracking-wider">SKYFORGE</span>
            <div className="text-xs text-[#00ff41]/50">/ tools / dictionary</div>
          </div>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#00d4ff]/50" />
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search attributes..." 
            className="w-64 pl-10 bg-[#0a0a0a] border-[#00d4ff]/30 text-[#00d4ff] font-mono"
          />
        </div>
      </header>

      <Card className="bg-[#0f0f0f]/80 border-[#00d4ff]/30">
        <CardHeader>
          <CardTitle className="text-[#00d4ff] flex items-center gap-2">
            <BookOpen size={20} /> RADIUS DICTIONARY ({filtered.length} attributes)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center text-[#00ff41]/50 py-8">Loading...</div>
          ) : (
            <div className="h-[65vh] overflow-y-auto">
              <table className="w-full text-sm font-mono">
                <thead className="sticky top-0 bg-[#0f0f0f]">
                  <tr className="text-[#00d4ff]/70 border-b border-[#00d4ff]/20">
                    <th className="text-left py-2 px-3">ATTRIBUTE</th>
                    <th className="text-left py-2 px-3">TYPE</th>
                    <th className="text-left py-2 px-3">VALUE</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((attr, i) => (
                    <tr key={i} className="border-b border-[#00d4ff]/10 hover:bg-[#00d4ff]/5">
                      <td className="py-2 px-3 text-[#00ff41]">{attr.name}</td>
                      <td className="py-2 px-3 text-[#ff00ff]">{attr.type}</td>
                      <td className="py-2 px-3 text-[#888]">{attr.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
