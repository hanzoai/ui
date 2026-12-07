'use client'

import { XStack, YStack } from '@hanzo/gui'
/**
 * The gallery — every component @hanzo/ui exports, rendered once, in every
 * variant that carries its own styling.
 *
 * It exists because three different jobs need the same answer to "what does this
 * package have to style", and three copies of that list would drift:
 *
 *   1. `scripts/gen-css.mjs` renders this in Node and harvests the atomic CSS
 *      that render produces. A component missing here ships with classes and no
 *      rules — the exact defect this package now guarantees against.
 *   2. `src/gallery.test.tsx` mounts it, so a component that throws on first
 *      paint fails the build.
 *   3. The consumer test installs the tarball and renders this in a browser,
 *      then asserts computed styles against it.
 *
 * So the list is the specification, and the generator, the unit test and the
 * consumer test all read it. Add a component to the barrel, add it here.
 *
 * Variants are enumerated rather than sampled: gui compiles each distinct style
 * VALUE to its own class, so an unrendered variant is an unwritten rule.
 */
import { useState } from 'react'
import { Box } from './box'
import { Section } from './gallery/section'
import { Records } from './gallery/records'
import { Mosaics } from './gallery/mosaic'
import { Workbench } from './product/Workbench'
import { Skeleton } from './product/Skeleton'
import { ConnectionBadge } from './product/ConnectionBadge'
import { ProjectThumb } from './product/ProjectThumb'
import { Split } from './product/Split'
import { TooltipAnchor } from './product/TooltipAnchor'
import { DialogTemplate } from './product/DialogTemplate'
import { ChipSelect } from './product/ChipSelect'
import { RepoSelect } from './product/RepoSelect'
import { BranchSelect } from './product/BranchSelect'
import { UsageMeter } from './product/UsageMeter'
import { LimitedBanner } from './product/LimitedBanner'
import { PlanUsage } from './product/PlanUsage'
import { limitsOf } from './product/limits'
import { ModelPicker } from './models'
import {
  Aside,
  AsideToggle,
  Code,
  Chat,
  Composer,
  EmptyPrompt,
  Failure,
  Home,
  Header as ChatHeader,
  Message,
  ShareButton,
  Step,
  Sidebar,
  SidebarFolder,
  SidebarHeader,
  SidebarItem,
  SidebarNewChat,
  SidebarScroll,
  SidebarSection,
  SidebarUser,
  SessionRail,
  RailBar,
  RailNotice,
  Sources,
  Thread,
  type Source,
} from './chat'

import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, AlertDialog, AlertDialogAction,
  AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, ContextMenu, ContextMenuContent, ContextMenuItem,
  ContextMenuLabel, ContextMenuSeparator, ContextMenuTrigger, HoverCard, HoverCardContent,
  HoverCardTrigger, RadioGroup, RadioGroupItem, ToggleGroup, ToggleGroupItem,
  AspectRatio, Avatar, AvatarFallback, Badge, Button, Card, CardAction, CardContent,
  CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Collapsible,
  CollapsibleContent, CollapsibleTrigger, Command, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList, CommandSeparator, CommandShortcut, Dialog, DialogContent,
  DialogDescription, DialogFooter, DialogHeader, DialogTitle, DropdownMenu,
  DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger, Input, Label, Popover, PopoverContent, PopoverTrigger, Progress,
  ResizableHandle, ResizablePanel, ResizablePanelGroup, ScrollArea, Select, SelectContent,
  SelectItem, SelectTrigger, SelectValue, Separator, Slider, Switch, Tabs, TabsContent,
  TabsList, TabsTrigger, Textarea, Toaster, Tooltip, TooltipContent, TooltipProvider,
  TooltipTrigger, Band, CardMedia, CommandDialog, Spinner, Text,
  Screen, Fill,
  type BadgeVariant, type ButtonSize, type ButtonVariant,
} from './backends/gui'
// Off the barrel — web-only, so it is imported the way a consumer imports it.
import { Cell, Grid } from './grid'
import { IamProvider } from '@hanzo/iam/react'
import { SignIn } from './auth'
import { ChoiceCard, ChoiceGroup, Stepper } from './backends/gui'
import { Page as OnboardingPage } from './onboarding/frame'
import { adopt } from './onboarding/plans'
import { CreateAccount } from './onboarding/account'
import { Enterprise, Plans, Pro, Seats, TeamName, UseCards } from './onboarding/screens'

// The onboarding screens price from the live catalog, which a render has not read;
// these rows stand in for it so every screen draws (the prices are not shipped).
adopt([
  { slug: 'free', name: 'Free', price: 0 },
  { slug: 'dev', name: 'Pro', price: 2000, annualTotal: 20000 },
  { slug: 'max-5x', name: 'Max 5x', price: 10000, annualTotal: 100000 },
  { slug: 'max-20x', name: 'Max 20x', price: 20000, annualTotal: 200000 },
  { slug: 'team', name: 'Team', price: 2500, annualTotal: 24000 },
  { slug: 'team-premium', name: 'Team premium', price: 10400, annualTotal: 104000 },
])
import { BookOpen, Plug } from '@hanzogui/lucide-icons-2'
// The settings page and its section parts. Aliased where a part shares a word
// with a primitive above (`Card`, `Field`), exactly as a consumer importing both
// would have to.
import {
  Card as SettingsCard,
  Field as SettingsField,
  Group as SettingsGroup,
  Heading as SettingsHeading,
  Note,
  Once,
  Row as SettingsRow,
  Settings,
  Soft,
} from './settings'
// A catalogue page — web-only, like the grid its cards lay out on.
import { Add, Featured, Shelf, Tile, Tiles } from './catalog'
// Help and preferences — web-only, fixed to the window, off the barrel.
import { Corner } from './corner'
import {
  Attachments,
  CHAT,
  Console,
  DEVICES,
  Feedback,
  FileTabs,
  FileTree,
  ModeSelect,
  PageSelect,
  PreviewFrame,
  ProjectChip,
  Suggestions,
  SUGGESTIONS,
  VIEWS,
  Views,
  Workspace,
} from './agents'

/** A real <img> with real intrinsic pixels, inline so nothing hits the network.
 *  120x40 on purpose: the wrong ratio for every box it goes in, so a frame that
 *  fails to cover-fit its child is visible rather than merely untested. */
const SWATCH =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    // `#` is written literally and encodeURIComponent turns it into %23. Writing
    // %23 here instead double-encodes it to %25888, the fill is invalid, and the
    // swatch silently renders black — which it did.
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#888"/></svg>',
  )

const BUTTON_VARIANTS: ButtonVariant[] = [
  'default', 'destructive', 'outline', 'secondary', 'ghost', 'link', 'primary', 'linkFG', 'linkMuted',
]
const BUTTON_SIZES: ButtonSize[] = ['default', 'sm', 'lg', 'icon', 'icon-sm', 'icon-lg']
const BADGE_VARIANTS: BadgeVariant[] = ['default', 'secondary', 'destructive', 'outline']

/** A thread for `Chat`, which takes the turns as data rather than as children. */
const TURNS = [
  { id: 't1', role: 'user' as const, content: 'ask' },
  { id: 't2', role: 'assistant' as const, content: 'answering' },
]

/** The chat shell is callbacks-out, and this list only needs them to exist. */
const NOOP = () => {}

/** The sessions a rail lists: every status, because each draws its own dot. */
const SESSIONS = [
  { id: 's1', title: 'Rolling update and bootstrap CD', status: 'running' as const },
  { id: 's2', title: 'Reset to 2025 version', status: 'done' as const },
  { id: 's3', title: 'Paused audit', status: 'paused' as const },
  { id: 's4', title: 'Enterprise/OSS feature audit', status: 'error' as const },
  { id: 's5', title: 'Idle one', status: 'idle' as const },
]

/** A settings page's sections, in two groups, so both group labels render. */
const ENTRIES = [
  { id: 'general', label: 'General', group: 'Settings' },
  { id: 'account', label: 'Account', group: 'Settings' },
  { id: 'keys', label: 'API keys', group: 'Code' },
]

/** A shelf's kinds, one with an icon and one without, so the tab draws both. */
const KINDS = [
  { id: 'skills', label: 'Skills', icon: BookOpen },
  { id: 'connectors', label: 'Connectors', icon: Plug },
]

/** A loader that never needs to answer — the chips render closed. */
const NONE = async () => ({ repos: [], branches: [], items: [] })

/** Two: one with a host and one without, so the card's second line and its
 *  letter fallback are both rendered rules. */
const SOURCES: Source[] = [
  { id: 'a', title: 'The one chat surface', href: 'https://hanzo.ai', host: 'hanzo.ai' },
  { id: 'b', title: 'A reference with a title long enough to reach the three-line clamp' },
]

/** One section. Plain CSS on a plain div — the gallery is a harness, and laying
 *  it out with the components under test would make a layout bug read as a
 *  styling bug. Rows wrap so the same tree is legible at 390px and at 1280px,
 *  which is what makes the screenshot baselines worth comparing. */
/**
 * A wrapped row, and deliberately NOT a grid.
 *
 * A grid was tried — `auto-fit` + `minmax(min(100%, 220px), 1fr)` — and it laid
 * out cleanly at all fifteen width×density combinations while looking markedly
 * worse: a section holds nine 36px buttons AND a 320px panel, so a uniform track
 * gives every chip a 220px cell and scatters one row of buttons across three
 * columns of mostly air. A grid is the right tool for a set of things that are
 * alike. These are not alike, and `flex-wrap` sizing each item to itself is the
 * standard that fits.
 *
 * `align-items: flex-start` is the part that was actually wrong before. It was
 * `center`, which floated every item against the tallest in its wrapped line, so
 * a 36px button sat halfway down beside a 320px panel with no relationship to
 * it. Most of what read as raggedness was that one word.
 */
const USAGE = limitsOf({
  plan: 'max-20x',
  state: 'limited',
  classes: {
    premium: { percent: 100, state: 'limited', paying: 'none', resets_at: '2026-10-31T00:00:00Z' },
    ours: { percent: 85, state: 'near', paying: 'plan', resets_at: '2026-10-31T00:00:00Z', window: { percent: 40, state: 'ok', resets_at: '2026-10-31T00:00:00Z' } },
    free: { percent: 20, state: 'ok', paying: 'credits', resets_at: '2026-10-31T00:00:00Z' },
  },
  actions: [
    { kind: 'upgrade', label: 'Upgrade', url: 'https://hanzo.ai/pay/cart' },
    { kind: 'topup', label: 'Add prepaid credit', url: 'https://hanzo.ai/pay/amount/card' },
  ],
})!


/**
 * Every component, once. `data-gallery` names each section so a browser test can
 * scope its assertions without depending on document order.
 */
export const Gallery = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 28, padding: 24, maxWidth: 928 }}>
    {/* The type scale, rendered. Nothing else in this gallery sets text above
        16px, so rungs 7–16 — every display size — had no rule extracted, no
        screenshot, and no coverage: the leading and tracking they carry could be
        anything and all three test layers would still pass. A scale is part of
        the surface a package styles, so it is specified here like a component. */}
    <Section name="type">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
        {([11, 10, 9, 7, 6, 4, 3, 2, 1] as const).map((rung) => (
          <Text key={rung} fontSize={`$${rung}` as never} lineHeight={`$${rung}` as never} letterSpacing={`$${rung}` as never}>
            Hanzo — the Open AI Cloud
          </Text>
        ))}
      </div>
    </Section>

    <Section name="button">
      {BUTTON_VARIANTS.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
      {BUTTON_SIZES.map((size) => (
        <Button key={size} size={size}>
          {size}
        </Button>
      ))}
      <Button disabled>disabled</Button>
      <Button isLoading>loading</Button>
    </Section>

    <Section name="badge">
      {BADGE_VARIANTS.map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </Section>

    <Section name="card">
      <Card>
        <CardHeader>
          <CardTitle>Card title</CardTitle>
          <CardDescription>Card description</CardDescription>
          <CardAction>
            <Button size="sm" variant="ghost">
              action
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>Card content</CardContent>
        <CardFooter>Card footer</CardFooter>
      </Card>
    </Section>

    <Section name="form">
      <Label>Label</Label>
      <Input placeholder="Input" />
      <Input placeholder="Password" type="password" />
      <Textarea placeholder="Textarea" />
      <Checkbox />
      <Checkbox checked />
      <Switch />
      <Switch checked />
      <Slider defaultValue={[40]} />
      <Progress value={40} />
      {/* Both orientations: the root restores `flexDirection` from `orientation`
          (gui consumes it for aria + roving focus and never forwards it), so the
          row axis is a distinct style VALUE and needs its own render. */}
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" />
        <RadioGroupItem value="c" disabled />
      </RadioGroup>
      <RadioGroup orientation="horizontal" defaultValue="a">
        <RadioGroupItem value="a" />
        <RadioGroupItem value="b" />
      </RadioGroup>
    </Section>

    {/* Every variant x size, because gui compiles each distinct style value to
        its own class — an unrendered combination is an unwritten rule. Both
        `type`s: single gets `role=radiogroup` + `aria-checked`, multiple gets
        `toolbar` + `aria-pressed`, and the two selected fills differ. */}
    <Section name="toggle-group">
      {(['default', 'outline'] as const).map((variant) =>
        (['default', 'sm', 'lg'] as const).map((size) => (
          <ToggleGroup
            key={`${variant}-${size}`}
            type="single"
            defaultValue="a"
            variant={variant}
            size={size}
          >
            <ToggleGroupItem value="a">A</ToggleGroupItem>
            <ToggleGroupItem value="b">B</ToggleGroupItem>
            <ToggleGroupItem value="c" disabled>
              C
            </ToggleGroupItem>
          </ToggleGroup>
        )),
      )}
      <ToggleGroup type="multiple" defaultValue={['a']}>
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="single" orientation="vertical" defaultValue="a">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>
    </Section>

    {/* Open on purpose: `AccordionContent` mounts only while its item is, so a
        closed accordion writes no rule for the panel or the rotated chevron. */}
    <Section name="accordion">
      <Accordion type="single" collapsible defaultValue="one">
        <AccordionItem value="one">
          <AccordionTrigger>Accordion trigger</AccordionTrigger>
          <AccordionContent>Accordion content</AccordionContent>
        </AccordionItem>
        <AccordionItem value="two">
          <AccordionTrigger>Second trigger</AccordionTrigger>
          <AccordionContent>Second content</AccordionContent>
        </AccordionItem>
      </Accordion>
    </Section>

    <Section name="tabs">
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">Panel one</TabsContent>
      </Tabs>
    </Section>

    <Section name="surface">
      <Separator />
      <AspectRatio ratio={16 / 9} />
      <Avatar>
        <AvatarFallback>HZ</AvatarFallback>
      </Avatar>
      <ScrollArea height={80}>Scroll area</ScrollArea>
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel />
        <ResizableHandle />
        <ResizablePanel />
      </ResizablePanelGroup>
    </Section>

    <Mosaics />

    <Section name="connection-badge">
      <ConnectionBadge method="OAuth" extra="acme/site" onDisconnect={() => {}} />
      <ConnectionBadge method="API key" onDisconnect={() => {}} disconnecting />
    </Section>

    <Section name="project-thumb">
      {/* No slug and no live URL: the monogram, which is the state that carries
          this component's own styling. A capture or a frame is a picture from
          somewhere else and paints no rules of ours. */}
      <div style={{ width: 240 }}>
        <ProjectThumb name="Acme" />
      </div>
    </Section>

    <Section name="split">
      <div style={{ width: 360, height: 120 }}>
        <Split left={<Box>left</Box>} right={<Box>right</Box>} />
      </div>
    </Section>

    <Section name="spinner">
      {[12, 16, 20, 32].map((size) => (
        <Spinner key={size} size={size} />
      ))}
    </Section>

    <Section name="collapsible">
      <Collapsible open>
        <CollapsibleTrigger>Collapsible trigger</CollapsibleTrigger>
        <CollapsibleContent>Collapsible content</CollapsibleContent>
      </Collapsible>
    </Section>

    <Section name="command">
      <Command>
        <CommandInput />
        <CommandList>
          <CommandEmpty>No results</CommandEmpty>
          <CommandGroup heading="Group">
            <CommandItem value="a">
              Item<CommandShortcut>⌘A</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
        </CommandList>
      </Command>

      {/* CommandDialog, OPEN, driving a host-owned preview from the highlighted
          row. That readout is the assertion: before CommandDialog forwarded the
          palette's props it rendered `<Command>` bare, `onValueChange` never
          reached a host, and a two-pane palette was impossible — which is why
          hanzo.app rebuilt the dialog by hand. `shouldFilter` comes through the
          same forwarding, so typing must narrow the list. */}
      <CommandDialog
        open
        defaultValue="alpha"
        onValueChange={(v) => {
          const el = document.querySelector('[data-palette-selected]')
          if (el) el.setAttribute('data-palette-selected', v)
        }}
      >
        <CommandInput />
        <CommandList>
          <CommandEmpty>No results</CommandEmpty>
          <CommandGroup heading="Palette">
            <CommandItem value="alpha">alpha</CommandItem>
            <CommandItem value="beta">beta</CommandItem>
            <CommandItem value="gamma">gamma</CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      <span data-palette-selected="" />
    </Section>

    {/* The model picker, OPEN, over a catalogue with a premium model, a paused
        class and a research preview (listed, never picked). */}
    <Section name="models">
      <ModelPicker
        open
        value="zen6"
        onChange={NOOP}
        limits={{ classes: { premium: { state: 'limited' } } }}
        models={[
          { id: 'enso-auto', owned_by: 'hanzo', family: 'enso', class: 'ours', name: 'Enso' },
          { id: 'zen6', owned_by: 'zenlm', family: 'zen', class: 'ours', name: 'Zen 6', context_window: 1_000_000 },
          { id: 'anthropic/claude-sonnet-4.5', owned_by: 'anthropic', class: 'premium', name: 'Claude Sonnet 4.5', context_window: 1_000_000 },
        ]}
      />
    </Section>

    {/* Portalled surfaces. Rendered open so their panels produce styles too —
        closed, they render nothing and their rules would never be written. */}
    <Section name="overlay">
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog title</DialogTitle>
            <DialogDescription>Dialog description</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button size="sm">OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DropdownMenu open>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Label</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover open>
        <PopoverTrigger>Popover</PopoverTrigger>
        <PopoverContent>Popover content</PopoverContent>
      </Popover>
      <Select open>
        <SelectTrigger>
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="x" index={0}>
            Option
          </SelectItem>
        </SelectContent>
      </Select>
      <TooltipProvider delay={0}>
        <Tooltip open>
          <TooltipTrigger>Tooltip</TooltipTrigger>
          <TooltipContent>Tooltip content</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alert title</AlertDialogTitle>
            <AlertDialogDescription>Alert description</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <HoverCard open>
        <HoverCardTrigger>Hover card</HoverCardTrigger>
        <HoverCardContent>Hover card content</HoverCardContent>
      </HoverCard>
      {/* ContextMenu is the one surface this list cannot open: it has no `open`
          prop by design (Radix's has none either) — it opens from a real
          `contextmenu` event, which no static render fires. Its panel and row
          style objects are byte-identical IN VALUE to dropdown-menu.tsx's, and
          gui keys an atomic class on the value, so those rules are already
          written by the DropdownMenu above. Only the trigger is new here. */}
      <ContextMenu>
        <ContextMenuTrigger>Context menu</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuLabel>Label</ContextMenuLabel>
          <ContextMenuSeparator />
          <ContextMenuItem>Item</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <Toaster />
    </Section>
    <Section name="layout">
      {/* A Grid of SEVEN cards — deliberately not a multiple of any column
          count, so an uneven last row is exercised at every width. The consumer
          test measures these at 390/768/1280: equal widths within a row, zero
          horizontal overflow, and every media box taller than zero. */}
      <Grid columns={{ min: 240 }} gap="$3" style={{ width: '100%' }} data-grid="auto">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i}>
            <CardMedia ratio={16 / 10}>
              <img src={SWATCH} alt="" />
            </CardMedia>
            <CardHeader>
              <CardTitle>Card {i}</CardTitle>
              <CardDescription>Sized by its content, never by a pinned height.</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </Grid>

      {/* The capped grid: 2-up on a phone, never more than 4 on a desktop, with
          no breakpoint props anywhere. Six items so the cap has something to
          refuse. */}
      <Grid columns={{ min: 160, max: 4 }} gap="$3" style={{ width: '100%' }} data-grid="capped">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Card key={i}><CardContent>cap {i}</CardContent></Card>
        ))}
      </Grid>

      {/* A track WIDER than a phone. This is the case `min(Npx, 100%)` exists
          for: a bare minmax(900px, 1fr) forces a 900px column into a 390px
          window and the document scrolls sideways. A 240px min never shows it,
          because 240 already fits. */}
      <Grid columns={{ min: 900 }} gap="$3" style={{ width: '100%' }} data-grid="wide">
        <Card><CardContent>wide</CardContent></Card>
        <Card><CardContent>wide</CardContent></Card>
      </Grid>

      {/* The other two spellings of a track list, so all four reach the
          generator and the consumer test. A LIST is one entry per track — a
          bare number in it is px, anything else is already a track size — and a
          STRING is a written track list, passed through untouched so the prop
          never becomes the reason to drop out of the component. Neither can be
          inferred from the count form: `list()` takes a different branch for
          each, and a branch nothing renders is a branch nothing measures. */}
      <Grid columns={['2fr', '1fr']} gap="$3" style={{ width: '100%' }} data-grid="list">
        <Card><CardContent>2fr</CardContent></Card>
        <Card><CardContent>1fr</CardContent></Card>
      </Grid>

      <Grid columns="repeat(3, 1fr)" gap="$3" style={{ width: '100%' }} data-grid="written">
        <Card><CardContent>a</CardContent></Card>
        <Card><CardContent>b</CardContent></Card>
        <Card><CardContent>c</CardContent></Card>
      </Grid>

      {/* Fixed count, and one child holds an unbreakable string. `minmax(0,1fr)`
          is the only reason this row stays even. */}
      {/* The wrapper clips: in the HEALTHY case the nowrap span is wider than its
          285px cell and would otherwise scroll the page, which is a different
          failure from the one under test. */}
      <div style={{ width: '100%', overflow: 'hidden' }}>
        <Grid columns={3} gap="$3" style={{ width: '100%' }} data-grid="fixed">
          <Card><CardContent>short</CardContent></Card>
          <Card>
            <CardContent>
              {/* nowrap, so its min-content really is the whole string. A long
                  BREAKABLE string proves nothing — the browser wraps it and the
                  track never feels it, which is why the first version of this
                  probe stayed green through the mutation. */}
              <span style={{ whiteSpace: 'nowrap' }}>
                MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM
              </span>
            </CardContent>
          </Card>
          <Card><CardContent>short</CardContent></Card>
        </Grid>
      </div>

      {/* Placement, the half a track list cannot express. `col`/`row` take a
          NUMBER to span and a string to place, so a caller never writes
          `gridColumn` by hand. The wide cell spans two of the three tracks; the
          measurement is that its box really is two tracks plus one gap. */}
      <Grid columns={3} rows={2} gap="$3" style={{ width: '100%' }} data-grid="cells">
        <Cell col={2} data-cell="span2"><Card><CardContent>spans two</CardContent></Card></Cell>
        {/* Down the page, which is the axis `rows` names and the one nothing here
            exercised: `place()` is one function for both, but `gridRow` and
            `gridColumn` are two properties and only one of them was ever set. */}
        <Cell row={2} data-cell="rows2"><Card><CardContent>spans two rows</CardContent></Card></Cell>
        <Cell data-cell="plain"><Card><CardContent>one</CardContent></Card></Cell>
        <Cell row="2 / 4" data-cell="rowplaced"><Card><CardContent>placed down</CardContent></Card></Cell>
        <Cell col="1 / -1" data-cell="full"><Card><CardContent>the whole row</CardContent></Card></Cell>
      </Grid>

      {/* Four times the content of its neighbour: a Card GROWS, it does not clip. */}
      <div
        data-grid="growth"
        style={{ display: 'flex', alignItems: 'flex-start', gap: 12, width: '100%' }}
      >
        <Card data-card="lean"><CardContent>one line</CardContent></Card>
        <Card data-card="fat">
          <CardContent>one line</CardContent>
          <CardContent>two line</CardContent>
          <CardContent>three line</CardContent>
          <CardContent>four line</CardContent>
        </Card>
      </div>

      <Card interactive data-card="interactive">
        <CardHeader><CardTitle>Interactive card</CardTitle></CardHeader>
      </Card>

      <Band measure={600} data-section="demo">
        <CardTitle>Section</CardTitle>
      </Band>

      {/* The Button constraint. A Button PINS its height, correctly — it is a
          control. Given a block child it must not silently clip it to a sliver,
          which is the defect that shipped a 119px thumbnail rendered at 30px. */}
      {/* `$mono` must resolve to a real face. gui emits nothing at all for a
          font token it does not know, so this renders as proof the token exists
          rather than as decoration. */}
      <CardTitle fontFamily="$mono" data-type="mono">1234567890</CardTitle>

      <Button data-button="block-child">
        <span data-block-child style={{ display: 'block', height: 119, width: 119 }} />
      </Button>
    </Section>

    {/* Every dock side, because gui compiles each distinct style VALUE to its
        own class — a side never rendered is a rule never written. */}
    <Section name="workbench">
      {/* 880 is the width this demo needs — three docks around a centre — and it
          is a MAXIMUM, not a floor. Written as a flat `width` it stayed 880 in a
          390px viewport and dragged the whole document to 759px of horizontal
          scroll, which is the one thing a page may never do. A component with an
          intrinsic minimum width scrolls inside its OWN box; the body does not
          scroll for it. */}
      <div style={{ display: 'flex', height: 220, width: '100%', maxWidth: 880, overflowX: 'auto' }}>
        <Workbench
          left={{ tabs: [{ id: 'files', title: 'Files', content: <CardTitle>left</CardTitle> }] }}
          right={{
            tabs: [
              { id: 'chat', title: 'Side chat', content: <CardTitle>chat</CardTitle> },
              { id: 'browser', title: 'Browser', content: <CardTitle>browser</CardTitle> },
            ],
          }}
          bottom={{
            tabs: [
              { id: 'console', title: 'Console', closable: false, content: <CardTitle>console</CardTitle> },
            ],
          }}
        >
          <CardTitle>center</CardTitle>
        </Workbench>
      </div>
    </Section>


    {/* The product layer's three arrangements. They are here for the same
        reason everything else is: gui writes an atomic rule the first time a
        style VALUE renders, so a component missing from this list ships with
        classes the packaged stylesheet has no rules for — correct only after
        the runtime has caught up, which is never true of a first paint or a
        static render. The Skeleton widths are enumerated because 100% and 60%
        are two distinct values and each needs its own rule. */}
    <Section name="product-arrangements">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 320 }}>
        <Skeleton width={120} />
        <Skeleton width="100%" height={72} rounded="$4" />
        <Skeleton.Text lines={3} />
      </div>
      <TooltipAnchor description="Delete this agent">
        <Button>hinted</Button>
      </TooltipAnchor>
      {/* `open` so the portalled content actually renders and its rules are
          harvested — a closed dialog styles nothing. */}
      <Dialog open>
        <DialogTemplate
          title="Delete agent"
          description="This removes every run recorded against it."
          confirm={{ label: 'Delete', tone: 'danger' }}
        >
          <CardTitle>body</CardTitle>
        </DialogTemplate>
      </Dialog>
    </Section>

    {/* Plan usage: every state's bar colour, a short window, every caption,
        both sizes, and a pause with its two actions. */}
    <Section name="usage-limits">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 480 }}>
        {(['md', 'sm'] as const).map((size) => (
          <UsageMeter key={size} size={size} limits={USAGE} />
        ))}
        <LimitedBanner
          message="Premium models are paused until Oct 31. You're chatting on Zen Free."
          actions={USAGE.actions}
          onAction={() => {}}
          onUsage={() => {}}
          onClose={() => {}}
        />
        <PlanUsage
          limits={{ ...USAGE, state: 'ok', period_start: '2026-10-01T00:00:00Z', period_end: '2026-10-31T00:00:00Z', creditsAfterAllowance: true }}
          onAction={() => {}}
          onCredits={async () => {}}
          creditsHref="https://hanzo.ai/pay"
          addCreditsHref="https://hanzo.ai/pay/amount/card"
        />
        <PlanUsage limits={{ ...USAGE, plan: '' }} onAction={() => {}} />
      </div>
    </Section>

    {/* The chat shell. Variants are enumerated because gui writes a rule per
        style VALUE: user and assistant turns, busy and idle, a composer with a
        hint and one without are each their own rule. */}
    <Section name="chat">
      {/* A chat shell is an APP shell: a header, a thread that takes the slack,
          a composer pinned under it. Sized in relative units because a fixed
          520×320 is a lie about the component — the thread alone renders ~976px
          of turns, so a 320px box does not scroll it, it lets it paint over
          whatever follows. `minHeight` is what makes the thread's `flex: 1`
          mean something: `grow` needs a definite parent to grow into. */}
      {/* The shell is a COMPONENT now. This used to be a hand-written div
          carrying six declarations, and getting any of them wrong is the bug
          Screen exists to remove. */}
      <Screen height="min(72vh, 620px)" minH={420} maxW={720} gap="$3">
        <ChatHeader
          title="A conversation with a long enough name to clamp"
          leading={<AsideToggle />}
          onOpenMenu={NOOP}
        >
          <ShareButton />
          <AsideToggle />
        </ChatHeader>
        <Fill>
          <Message role="user">plain Fill — the middle, without a Thread</Message>
        </Fill>
        <Thread>
          <Message role="user">ask</Message>
          <Message role="assistant" icon={<Spinner />} actions={<Badge>copy</Badge>}>
            {/* Every state draws a different mark and the error state a
                different border, so each is its own rule. `open` on one and a
                body on another: a step with no children renders no chevron and
                no trigger, which is a different tree, not a different value. */}
            <Step name="shell" status="running" detail="git status --porcelain" />
            <Step name="write" status="done" detail="src/index.ts" defaultOpen>
              <Code language="json" value="{}">{'{}'}</Code>
            </Step>
            <Step name="fetch" status="error" detail="timed out">
              plain body
            </Step>
            <Step name="plan" status="cancelled" />
            <Code language="typescript" value="const x = 1">const x = 1</Code>
            <Sources sources={SOURCES} />
          </Message>
          <Message role="assistant" busy>
            answering
          </Message>
          <Message role="assistant">
            <Failure onRetry={NOOP}>The model stopped before finishing.</Failure>
          </Message>
          {/* Without a retry it is a statement; that is a different tree. */}
          <Message role="assistant">
            <Failure>Rate limited.</Failure>
          </Message>
          {/* A caller's own bubble material: a different fill is a different
              rule, and `body` is what chat needs for its `glass` turn. */}
          <Message role="user" body={{ bg: '$color5', rounded: '$3' }}>
            restyled bubble
          </Message>
          <Message role="system">note</Message>
        </Thread>
        <Composer value="a draft" onChange={NOOP} onSend={NOOP} hint="Enter to send">
          <Badge>tool</Badge>
        </Composer>
        <Composer value="" onChange={NOOP} onSend={NOOP} onStop={NOOP} busy />
      </Screen>

      {/* `Chat` is the block above, composed. Everything it renders is already
          enumerated there, so this adds no atomic rule — it is here because the
          gallery is also what the render test and the consumer test mount, and a
          component absent from the list is one three layers do not check. Both
          states, because `empty` replaces the thread rather than sitting in it. */}
      <Screen height="min(72vh, 620px)" minH={420} maxW={720} gap="$3">
        <Chat
          messages={TURNS}
          streaming
          send={NOOP}
          stop={NOOP}
          composer={{ placeholder: 'Ask anything' }}
        />
      </Screen>
      <Screen height="min(72vh, 620px)" minH={420} maxW={720} gap="$3">
        <Chat messages={[]} send={NOOP} empty={<Message role="system">nothing yet</Message>} />
      </Screen>
      {/* The rail is its own column and never wraps into the one above. */}
      <Aside>
        <Sources sources={SOURCES} />
      </Aside>
      <div style={{ display: 'flex', width: '100%', maxWidth: 260, height: 320 }}>
        <Sidebar>
          <SidebarHeader title="Hanzo" onOpenSwitcher={NOOP} onSearch={NOOP} onCollapse={NOOP} />
          <SidebarNewChat onPress={NOOP} />
          <SidebarScroll>
            <SidebarSection label="Today">
              {/* Both rungs: active and idle are different rules. */}
              <SidebarItem active onPress={NOOP}>
                Selected thread
              </SidebarItem>
              <SidebarItem onPress={NOOP}>Another thread</SidebarItem>
            </SidebarSection>
            <SidebarFolder name="Archive" defaultOpen>
              <SidebarItem onPress={NOOP}>Nested thread</SidebarItem>
            </SidebarFolder>
          </SidebarScroll>
          <SidebarUser name="z" secondary="z@hanzo.ai" onPress={NOOP} onHelp={NOOP} />
        </Sidebar>
      </div>
    </Section>

    {/* The builder's workspace (@hanzo/ui/agents). Every state that carries its
        own styling: the chosen and idle segment, the chosen and idle tree row
        and tab, a dirty tab and an unreadable file, an empty and a framed
        preview with its toolbar, a shut and an open console with every level,
        and a pressed and idle verdict. */}
    <Section name="workspace">
      <div style={{ display: 'flex', width: '100%', height: 420 }}>
        <Workspace
          start={<ProjectChip name="MEGA Shop" onPress={NOOP} />}
          middle={
            <>
              <Views views={[...VIEWS, CHAT]} value="preview" onChange={NOOP} label="Editor view" />
              <Views views={DEVICES} value="desktop" onChange={NOOP} label="Device" labels="none" />
              <PageSelect pages={[{ id: '/', label: 'Homepage' }]} value="/" onChange={NOOP} />
            </>
          }
          end={<Button size="sm">Publish</Button>}
          chat={
            <>
              <Suggestions items={SUGGESTIONS} onPick={NOOP} onDismiss={NOOP} />
              <Attachments
                items={[
                  { id: 'a', kind: 'file', label: 'src/app.tsx' },
                  { id: 'b', kind: 'element', label: '<button> .cta' },
                  { id: 'c', kind: 'upload', label: 'shot.png' },
                ]}
                onRemove={NOOP}
              />
              <Feedback text="reply" verdict="up" onVerdict={NOOP} />
              <ModeSelect modes={[{ id: 'build', label: 'Build' }, { id: 'plan', label: 'Plan' }]} value="build" onChange={NOOP} />
            </>
          }
          dock={
            <Console
              lines={[
                { id: 1, level: 'log', text: 'log', source: 'run' },
                { id: 2, level: 'info', text: 'info' },
                { id: 3, level: 'warn', text: 'warn' },
                { id: 4, level: 'error', text: 'error' },
                { id: 5, level: 'debug', text: 'debug' },
              ]}
              height={200}
              onHeight={NOOP}
              onClear={NOOP}
              onRun={NOOP}
            />
          }
        >
          <PreviewFrame src="https://hanzo.ai/" toolbar={<Button size="icon-sm" variant="ghost">+</Button>} />
        </Workspace>
      </div>
      <div style={{ display: 'flex', width: 280, height: 240 }}>
        <FileTree files={['src/app.tsx', 'src/lib/a.ts', 'README.md']} value="src/lib/a.ts" onSelect={NOOP} />
      </div>
      <div style={{ display: 'flex', width: 360, height: 240 }}>
        <FileTabs
          files={[
            { path: 'src/app.tsx', content: 'export {}', dirty: true },
            { path: 'big.bin', error: 'Too large to show here.' },
          ]}
          value="src/app.tsx"
          onSelect={NOOP}
          onClose={NOOP}
          onChange={NOOP}
        />
      </div>
      <div style={{ display: 'flex', width: 280, height: 160 }}>
        <PreviewFrame src={null} />
      </div>
      <div style={{ display: 'flex', width: 360 }}>
        <Console lines={[]} height={36} onHeight={NOOP} />
      </div>
    </Section>

    {/* The sessions surface: the rail in both widths — the open one with its
        head (brand, search), a notice and a two-line account with a menu, the
        collapsed one with its search icon and a signed-out row — the phone's
        bar, both empty panes, and the composer in its one-line shape with the
        context row above it and the controls below — chips plain and quiet,
        idle and busy, because each is its own set of values. */}
    <Section name="sessions">
      <div data-rail="shell" style={{ display: 'flex', width: '100%', maxWidth: 560, height: 520, gap: 12 }}>
        <SessionRail
          brand="Hanzo Build"
          onSearch={NOOP}
          searchLabel="Search runs"
          onNew={NOOP}
          fresh
          links={[{ id: 'a', label: 'Artifacts', icon: <Badge>a</Badge> }]}
          more={[{ id: 'p', label: 'Projects', icon: <Badge>p</Badge> }]}
          recents={SESSIONS}
          active="s2"
          onOpen={NOOP}
          onSort={NOOP}
          notice={<RailNotice icon={<Badge>s</Badge>} title="Try Hanzo in Slack" action="Set up" onAction={NOOP} onDismiss={NOOP} />}
          account={{
            name: 'Dave',
            sub: 'acme',
            email: 'dave@acme.test',
            groups: [{ label: 'Organization', items: [{ id: 'acme', label: 'acme', active: true, onPress: NOOP }] }],
            onSignOut: NOOP,
          }}
          onCollapse={NOOP}
        />
        <SessionRail
          onNew={NOOP}
          onSearch={NOOP}
          recents={SESSIONS}
          onOpen={NOOP}
          collapsed
          onCollapse={NOOP}
          account={{ name: 'Sign in', onPress: NOOP }}
        />
      </div>
      <div style={{ width: '100%', maxWidth: 560 }}>
        <RailBar onMenu={NOOP} menuLabel="Open runs" brand="Hanzo Build" onBrand={NOOP} onSearch={NOOP} searchLabel="Search runs" />
      </div>
      <EmptyPrompt mark={<Badge>h</Badge>} />
      <div data-home="demo" style={{ display: 'flex', width: '100%', height: 320 }}>
        <Home mark={<Badge>h</Badge>}>
          <Composer value="" onChange={NOOP} onSend={NOOP} placeholder="Describe a task or ask a question" />
        </Home>
      </div>
      <div style={{ width: '100%', maxWidth: 768 }}>
        <Composer
          value=""
          onChange={NOOP}
          onSend={NOOP}
          placeholder="Describe a task or ask a question"
          pills={
            <>
              <ChipSelect name="Environment" label="Cloud" onChange={NOOP} items={[]} />
              <RepoSelect value={{ owner: 'hanzo-inc', name: 'cloud' }} onChange={NOOP} load={NONE} />
              <BranchSelect value="main" onChange={NOOP} load={NONE} />
              <ChipSelect name="Disabled" label="off" onChange={NOOP} items={[]} disabled />
            </>
          }
          carried={[{ id: 'f', label: 'notes.md', onRemove: NOOP }]}
          commands={[{ id: 'run', label: 'Run', keys: '⌘↵', run: NOOP }]}
          chips={[
            { id: 'a', label: 'Auto', on: true, onPress: NOOP },
            { id: 'b', label: 'Issues', onPress: NOOP },
          ]}
          mode={{ value: 'auto', set: NOOP, items: [{ id: 'auto', label: 'Auto', note: 'Runs on its own' }] }}
        />
      </div>
      <div style={{ width: '100%', maxWidth: 768 }}>
        <Composer value="a draft" onChange={NOOP} onSend={NOOP} onStop={NOOP} busy />
      </div>
    </Section>

    {/* A settings page (@hanzo/ui/settings): the grouped nav and the chip row
        (one is always hidden by width, and both carry the chosen entry and an
        idle one), and a section drawn from every part — a heading with its
        action, a group over a card whose first row and later row differ by
        their rule, a mono title, a field with its hint, the quiet line with
        and without an action, a note, and a credential shown once. */}
    <Section name="settings">
      <div data-settings="demo" style={{ display: 'flex', width: '100%', height: 560 }}>
        <Settings entries={ENTRIES} active="general" onPick={NOOP}>
          <YStack gap="$6">
            <SettingsHeading title="General" detail="How this surface looks and listens." action={<Button size="sm">Save</Button>} />
            <SettingsGroup title="Appearance" detail="Per browser.">
              <SettingsCard>
                <SettingsRow first title="Theme" detail="Follows the system." trailing={<Switch />} />
                <SettingsRow mono title="hk-live-3f9a" leading={<Badge>k</Badge>} />
              </SettingsCard>
            </SettingsGroup>
            <SettingsField label="Call me" hint="What the home page greets you by.">
              <Input placeholder="Name" aria-label="Call me" />
            </SettingsField>
            <SettingsCard>
              <Soft>No keys yet.</Soft>
            </SettingsCard>
            <Soft action={<Button size="sm">Sign in</Button>}>Sign in to see your settings.</Soft>
            <Note>Saved.</Note>
            <Once value="hk-live-3f9a0c" label="API key" />
          </YStack>
        </Settings>
      </div>
    </Section>

    {/* A catalogue page (@hanzo/ui/catalog): the shelf's tabs chosen and idle,
        Yours/Discover, the search and the Add, and the cards — a featured one,
        and tiles that open and do not, added and not, busy. */}
    {/* The corner: its trigger is what every page paints first, fixed to the
        window's bottom start corner, so its classes have to be in the sheet. */}
    <Section name="corner">
      <Corner
        help={[{ label: 'Docs', href: 'https://docs.hanzo.ai', icon: <BookOpen size={18} /> }]}
        language={{ value: 'en', options: [{ code: 'en', label: 'English' }], onChange: NOOP }}
        currency={{ value: 'USD', options: [{ code: 'USD', label: 'USD' }], onChange: NOOP }}
      />
    </Section>

    <Section name="catalog">
      <div data-shelf="demo" style={{ display: 'flex', width: '100%', height: 720 }}>
        <Shelf
          title="Customize"
          detail="What the agent brings to a run."
          tabs={KINDS}
          tab="skills"
          onTab={NOOP}
          view="discover"
          onView={NOOP}
          search="Search skills"
          query=""
          onQuery={NOOP}
          add="New skill"
          onAdd={NOOP}
        >
          <Featured title="Triage" detail="How we triage an issue." meta="Saved Sep 21" mark={<Badge>t</Badge>} onOpen={NOOP} action={<Add name="Triage" added={false} onPress={NOOP} />} />
          <Tiles label="Skills to add">
            <Tile title="git_repos" detail="List the forge's repositories." meta="git" mark={<Badge>g</Badge>} onOpen={NOOP} action={<Add name="git_repos" added={false} onPress={NOOP} />} />
            <Tile title="git_branches" detail="List a repository's branches." meta="git" onOpen={NOOP} action={<Add name="git_branches" added onPress={NOOP} />} />
            <Tile title="kms_secrets" detail="Read the names of an org's secrets." action={<Add name="kms_secrets" added={false} busy onPress={NOOP} />} />
          </Tiles>
        </Shelf>
      </div>
    </Section>

    {/* Box renders whatever `tw` read out of the classes, so the gallery has to
        carry a real utility string or none of those rules get written. */}
    <Section name="box">
      <XStack items="center" gap={16} px={24} py={12} rounded="var(--radius-lg, 0.75rem)" borderWidth={1}>
        <CardTitle>utility classes</CardTitle>
      </XStack>
      <YStack gap={8} maxW={768} ml="auto" mr="auto" overflow="hidden">
        <CardTitle>column</CardTitle>
      </YStack>
    </Section>

    {/* Sign-in and onboarding are drawn on the host's own page and rendered on
        the server, so their rules must be in the shipped sheet like any other
        component's. Every screen of the flow is here, in each state it has. */}
    <Section name="onboarding">
      <IamProvider config={{ serverUrl: 'https://hanzo.ai', clientId: 'hanzo-gallery', redirectUri: 'https://hanzo.ai/auth/callback' }} autoInit={false}>
        <SignIn />
        <SignIn mode="signup" />
        <SignIn frame={false} />
      </IamProvider>
      <CreateAccount email="you@example.com" onCreate={NOOP} onOther={NOOP} />
      <OnboardingPage site="Hanzo" title="Do more with Hanzo Pro" width={340}>
        <Pro interval="annual" setInterval={NOOP} onPro={NOOP} onFree={NOOP} onAll={NOOP} />
      </OnboardingPage>
      <OnboardingPage site="Hanzo" title="How are you planning to use Hanzo?" back={NOOP}>
        <UseCards onPick={NOOP} />
      </OnboardingPage>
      <OnboardingPage site="Hanzo" title="Plans that grow with you" busy width={1140}>
        <Plans interval="annual" setInterval={NOOP} onFree={NOOP} onPick={NOOP} onTeam={NOOP} />
      </OnboardingPage>
      <OnboardingPage site="Hanzo" title="Let’s create your team" center>
        <TeamName api="" onCreated={NOOP} />
      </OnboardingPage>
      <OnboardingPage site="Hanzo" title="Choose your seats and plan">
        <Seats interval="monthly" setInterval={NOOP} value={{ plan: 'team_premium', seats: 20 }} setValue={NOOP} onContinue={NOOP} onEnterprise={NOOP} />
      </OnboardingPage>
      <OnboardingPage site="Hanzo" title="Talk to our sales team">
        <Enterprise api="" onSent={NOOP} />
      </OnboardingPage>
      <ChoiceGroup label="Billing interval">
        <ChoiceCard selected onSelect={NOOP}>
          Monthly
        </ChoiceCard>
        <ChoiceCard selected={false} onSelect={NOOP}>
          Annually
        </ChoiceCard>
      </ChoiceGroup>
      <Stepper label="Seats" value={2} min={2} max={150} onChange={NOOP} />
    </Section>

    {/* The record kit — every part, in every variant,
        regular and compact. One module per group, still this one list. */}
    <Records />
  </div>
)

/**
 * A phone's page, driven: the bar opens the rail's drawer, and the host keeps
 * it open or shut and counts every close it is told of (`data-closes`).
 *
 * Not in the gallery, on purpose. The gallery holds a dozen modal surfaces open
 * so each is styled, and every one of them takes focus back the moment the
 * drawer lets go of it — so where focus lands after the drawer closes is a
 * question only a page with nothing else open can answer. The consumer suite
 * renders this at `?page=phone`: a real `<dialog>` moves focus on its own, and
 * jsdom's does not, so this is the only place the drawer's focus return is
 * measured.
 */
export function Phone() {
  const [open, setOpen] = useState(false)
  const [closes, setCloses] = useState(0)
  return (
    <div data-phone="demo" data-closes={closes} style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <RailBar
        onMenu={() => {
          setCloses(0)
          setOpen(true)
        }}
        menuLabel="Open runs"
        brand="Hanzo Build"
        onSearch={NOOP}
      />
      <SessionRail
        onNew={NOOP}
        recents={SESSIONS}
        onOpen={NOOP}
        open={open}
        onOpenChange={(next) => {
          if (!next) setCloses((n) => n + 1)
          setOpen(next)
        }}
        account={{ name: 'Dave', groups: [[{ id: 'usage', label: 'Usage', onPress: NOOP }]], onSignOut: NOOP }}
        label="Runs"
      />
    </div>
  )
}

export default Gallery
