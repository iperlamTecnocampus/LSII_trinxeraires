import { cn } from 'cn';

function AspectRatio({ ratio, className, style, ...props }: React.ComponentProps<'div'> & { ratio: number }) {
  return (
    <div
      data-slot="aspect-ratio"
      style={
        {
          '--ratio': ratio,
          ...style,
        } as React.CSSProperties
      }
      className={cn('relative aspect-(--ratio) overflow-hidden *:absolute *:inset-0 *:h-full *:w-full', className)}
      {...props}
    />
  );
}

export { AspectRatio };
