import { Inbox } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

export interface EmptyStateCardProps {
  title: string
  description?: string
}

export function EmptyStateCard({ title, description }: EmptyStateCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ocean-tint text-ocean">
          <Inbox className="h-6 w-6" />
        </div>
        <p className="text-base font-bold text-ink-primary">{title}</p>
        {description && (
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
