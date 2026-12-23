# prettier-tw-cn

A [Prettier](https://prettier.io) plugin that splits long Tailwind class strings
into several `cn()` arguments.


<table>
<tr>
<td valign="top">

### Before:

```tsx
<div className="absolute inset-0 overflow-auto overscroll-contain rounded-lg border border-line bg-transparent outline-hidden" />
```

</td>
<td valign="top">

### After:

```tsx
<div
  className={cn(
    "absolute inset-0 overflow-auto overscroll-contain rounded-lg border border-line bg-transparent",
    "outline-hidden",
  )}
/>
```

</td>
</tr>
</table>


## Setup

```ts
import type { Config } from "prettier";
import type { TwCnOptions } from "prettier-tw-cn";

const config: Config & TwCnOptions = {
  plugins: ["prettier-plugin-tailwindcss", "prettier-tw-cn"],
  classNameWidth: 100,
};

export default config;
```