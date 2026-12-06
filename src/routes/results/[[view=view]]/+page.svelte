<script lang="ts">
  import Page from '$lib/components/layout/Page.svelte';
  import ResultsView from '$lib/features/results/ResultsView.svelte';
  import { viewOf } from '$lib/features/results/views';
  import type { PageProps } from './$types';

  let { params }: PageProps = $props();
</script>

<!-- The live collection's rankings, in the view the address names (see views.ts). -->
<Page width="wide">
  <ResultsView view={viewOf(params.view)} />
</Page>
