import { memo } from 'react';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const DocumentRow = memo(({ label, format, icon: Icon, onClick, disabled }) => {
  const formatLabel = format ? format.split('/')[1]?.toUpperCase() : null;
  const isPdf = format?.includes('pdf');
  
  return (
    <div className="flex items-center justify-between py-2 px-3 bg-white rounded-lg border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
      <div className="flex items-center gap-3">
        <div className={cn(
          "p-1.5 rounded-lg",
          isPdf ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"
        )}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <span className="text-[12px] font-medium text-gray-700">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        {formatLabel && (
          <Badge variant="outline" className={cn(
            "text-[9px] px-1.5 py-0 font-medium border-0",
            isPdf ? "bg-red-50 text-red-600" : "bg-gray-100 text-gray-500"
          )}>
            {formatLabel}
          </Badge>
        )}
        <Button 
          size="sm" 
          variant="ghost" 
          className="h-7 w-7 text-gray-400 hover:text-blue-600 hover:bg-blue-100"
          onClick={onClick}
          disabled={disabled}
        >
          <Eye className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
});

DocumentRow.displayName = 'DocumentRow';
export default DocumentRow;
