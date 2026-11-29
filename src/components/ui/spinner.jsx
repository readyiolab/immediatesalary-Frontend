import { cn } from "@/lib/utils"

function Spinner({ className, ...props }) {
  return (
    <div 
      className={cn(
        "animate-spin rounded-full border-2 border-current border-t-transparent", 
        !className?.includes('h-') && !className?.includes('w-') && !className?.includes('size-') && "h-12 w-12",
        className
      )} 
      {...props}
    />
  );
}

Spinner.Full = ({ className }) => (
  <div className={cn("flex items-center justify-center min-h-[400px] text-slate-400", className)}>
    <Spinner className="text-slate-400" />
  </div>
);

export { Spinner }
