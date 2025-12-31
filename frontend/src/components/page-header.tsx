"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

interface PageHeaderProps {
  title?: string
  breadcrumb?: string
  showBack?: boolean
  children?: React.ReactNode
}

export function PageHeader({ title = "SKYFORGE", breadcrumb, showBack = true, children }: PageHeaderProps) {
  const router = useRouter()

  return (
    <header className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-4">
        {showBack && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => router.back()}
            className="border-[#00ff41]/50 text-[#00ff41] hover:bg-[#00ff41]/20 px-2"
          >
            &lt;
          </Button>
        )}
        <div>
          <Link href="/dashboard" className="text-2xl font-bold glow tracking-wider hover:opacity-80">{title}</Link>
          {breadcrumb && <div className="text-xs text-[#00ff41]/50">{breadcrumb}</div>}
        </div>
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </header>
  )
}
