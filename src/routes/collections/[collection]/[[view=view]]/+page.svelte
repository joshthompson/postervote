<script lang="ts">
  import Page from '$lib/components/layout/Page.svelte';
  import ResultsView from '$lib/features/results/ResultsView.svelte';
  import { viewOf } from '$lib/features/results/views';
  import type { PageProps } from './$types';

  let { params }: PageProps = $props();
</script>

<!-- /collections/<slug>[/<view>]: one collection's results, live from Convex or from its archive. -->
<Page width="wide">
  <ResultsView slug={params.collection} view={viewOf(params.view)} />
</Page>
