import { fireEvent, render, screen } from '@testing-library/react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText, buttonGroupVariants } from '@/components/ui/button-group';
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

describe('avatar primitives', () => {
  it.each([
    ['sm', 'sm'],
    ['lg', 'lg'],
  ] as const)('sets the %s size on the root', (size, expectedSize) => {
    render(
      <Avatar data-testid="avatar" size={size}>
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    );

    expect(screen.getByTestId('avatar')).toHaveAttribute('data-slot', 'avatar');
    expect(screen.getByTestId('avatar')).toHaveAttribute('data-size', expectedSize);
    expect(screen.getByText('AB')).toBeInTheDocument();
  });

  it('uses the default size when none is provided', () => {
    render(
      <Avatar data-testid="avatar">
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    );

    expect(screen.getByTestId('avatar')).toHaveAttribute('data-size', 'default');
  });

  it('renders an image with a fallback, a badge, and group count', () => {
    render(
      <AvatarGroup data-testid="avatar-group" className="custom-group">
        <Avatar size="lg">
          <AvatarImage src="/avatar.png" alt="Profile" />
          <AvatarFallback>Fallback</AvatarFallback>
          <AvatarBadge data-testid="avatar-badge">Online</AvatarBadge>
        </Avatar>
        <AvatarGroupCount data-testid="avatar-count">+2</AvatarGroupCount>
      </AvatarGroup>
    );

    expect(screen.getByTestId('avatar-group')).toHaveClass('custom-group');
    expect(screen.getByText('Fallback')).toBeInTheDocument();
    expect(screen.getByTestId('avatar-badge')).toHaveTextContent('Online');
    expect(screen.getByTestId('avatar-count')).toHaveTextContent('+2');
  });
});

describe('button group primitives', () => {
  it('uses a horizontal orientation by default and exposes variant classes', () => {
    render(
      <ButtonGroup data-testid="button-group">
        <ButtonGroupText>Actions</ButtonGroupText>
      </ButtonGroup>
    );

    expect(screen.getByRole('group')).toHaveAttribute('data-slot', 'button-group');
    expect(screen.getByRole('group')).toHaveClass(buttonGroupVariants({ orientation: 'horizontal' }));
    expect(screen.getByText('Actions')).toHaveAttribute('data-slot', 'button-group-text');
  });

  it('supports vertical groups, custom text rendering, and separators', () => {
    render(
      <ButtonGroup orientation="vertical" aria-label="Video actions">
        <ButtonGroupText render={<span data-testid="custom-text" />}>Edit</ButtonGroupText>
        <ButtonGroupSeparator data-testid="group-separator" orientation="horizontal" />
        <ButtonGroupSeparator data-testid="default-group-separator" />
        <ButtonGroupText>Delete</ButtonGroupText>
      </ButtonGroup>
    );

    expect(screen.getByRole('group', { name: 'Video actions' })).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByTestId('custom-text')).toHaveAttribute('data-slot', 'button-group-text');
    expect(screen.getByTestId('group-separator')).toHaveAttribute('data-orientation', 'horizontal');
    expect(screen.getByTestId('default-group-separator')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByText('Delete')).toBeInTheDocument();
  });
});

describe('separator', () => {
  it('defaults to a horizontal separator and allows a vertical orientation', () => {
    const { rerender } = render(<Separator data-testid="separator" />);

    expect(screen.getByTestId('separator')).toHaveAttribute('data-slot', 'separator');
    expect(screen.getByTestId('separator')).toHaveAttribute('data-orientation', 'horizontal');

    rerender(<Separator data-testid="separator" orientation="vertical" />);

    expect(screen.getByTestId('separator')).toHaveAttribute('data-orientation', 'vertical');
  });
});

describe('field primitives', () => {
  it('renders field sets, legends, labels, separators, and error states', () => {
    const { rerender } = render(
      <FieldSet>
        <FieldLegend>Account</FieldLegend>
        <FieldLegend variant="label">Sub-legend</FieldLegend>
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <FieldContent>
              <FieldTitle>Display handle</FieldTitle>
              <FieldDescription>Shown on your channel</FieldDescription>
            </FieldContent>
          </Field>
          <FieldSeparator>OR</FieldSeparator>
          <FieldSeparator />
          <FieldError errors={[]} />
          <FieldError errors={[{ message: 'First error' }]} />
          <FieldError errors={[{ message: 'Error A' }, { message: 'Error B' }, { message: 'Error A' }]} />
        </FieldGroup>
      </FieldSet>
    );

    expect(screen.getByText('Account')).toHaveAttribute('data-variant', 'legend');
    expect(screen.getByText('Sub-legend')).toHaveAttribute('data-variant', 'label');
    expect(screen.getByText('Display handle')).toBeInTheDocument();
    expect(screen.getByText('Shown on your channel')).toBeInTheDocument();
    expect(screen.getByText('OR')).toHaveAttribute('data-slot', 'field-separator-content');
    expect(screen.getByText('First error')).toBeInTheDocument();
    expect(screen.getByText('Error A')).toBeInTheDocument();
    expect(screen.getByText('Error B')).toBeInTheDocument();

    rerender(<FieldError />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('surface and data display primitives', () => {
  it('renders alert action, badge default variant, skeleton, card action/footer, table footer/caption, and tabs content', () => {
    render(
      <div>
        <Alert>
          <AlertTitle>Notice</AlertTitle>
          <AlertDescription>Updated</AlertDescription>
          <AlertAction>Dismiss</AlertAction>
        </Alert>
        <Badge>New</Badge>
        <Skeleton data-testid="skeleton" className="h-4 w-10" />
        <Card>
          <CardHeader>
            <CardTitle>Stats</CardTitle>
            <CardAction>Edit</CardAction>
          </CardHeader>
          <CardContent>Body</CardContent>
          <CardFooter>Footer</CardFooter>
        </Card>
        <Table>
          <TableCaption>Summary</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Metric</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Views</TableCell>
            </TableRow>
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell>Total</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
        <Tabs defaultValue="tab-1">
          <TabsList>
            <TabsTrigger value="tab-1">First</TabsTrigger>
          </TabsList>
          <TabsContent value="tab-1">Tab Panel</TabsContent>
        </Tabs>
      </div>
    );

    expect(screen.getByText('Dismiss')).toHaveAttribute('data-slot', 'alert-action');
    expect(screen.getByText('New')).toHaveAttribute('data-slot', 'badge');
    expect(screen.getByTestId('skeleton')).toHaveAttribute('data-slot', 'skeleton');
    expect(screen.getByText('Edit')).toHaveAttribute('data-slot', 'card-action');
    expect(screen.getByText('Footer')).toHaveAttribute('data-slot', 'card-footer');
    expect(screen.getByText('Summary')).toHaveAttribute('data-slot', 'table-caption');
    expect(screen.getByText('Total').closest('tfoot')).toHaveAttribute('data-slot', 'table-footer');
    expect(screen.getByText('Tab Panel')).toHaveAttribute('data-slot', 'tabs-content');
  });

  it('renders select group, label, separator and dropdown menu variants', async () => {
    render(
      <div>
        <Select defaultValue="one">
          <SelectTrigger aria-label="Choose option">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Numbers</SelectLabel>
              <SelectItem value="one">One</SelectItem>
              <SelectSeparator />
              <SelectItem value="two">Two</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <DropdownMenu open>
          <DropdownMenuTrigger>Open Menu</DropdownMenuTrigger>
          <DropdownMenuPortal>
            <DropdownMenuContent>
              <DropdownMenuGroup>
                <DropdownMenuLabel inset>Options</DropdownMenuLabel>
                <DropdownMenuItem>
                  Copy <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuCheckboxItem checked>Autoplay</DropdownMenuCheckboxItem>
                <DropdownMenuRadioGroup value="hd">
                  <DropdownMenuRadioItem value="hd">HD</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSub open>
                  <DropdownMenuSubTrigger inset>More</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem>Nested</DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenuPortal>
        </DropdownMenu>
      </div>
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'Choose option' }));
    expect(await screen.findByText('Numbers')).toHaveAttribute('data-slot', 'select-label');
    expect(screen.getByText('Options')).toHaveAttribute('data-slot', 'dropdown-menu-label');
    expect(screen.getByText('⌘C')).toHaveAttribute('data-slot', 'dropdown-menu-shortcut');
    expect(screen.getByText('Autoplay')).toBeInTheDocument();
    expect(screen.getByText('HD')).toBeInTheDocument();
    expect(screen.getByText('Nested')).toBeInTheDocument();
  });
});
