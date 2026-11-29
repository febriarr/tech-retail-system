export interface CategoryNode {
    id: string;
    parentId: string | null;
}

/** `id` beserta seluruh keturunannya (anak, cucu, ...). */
export function subtreeIds(nodes: readonly CategoryNode[], id: string): string[] {
    const childrenOf = new Map<string, string[]>();
    for (const node of nodes) {
        if (node.parentId === null) continue;
        childrenOf.set(node.parentId, [
            ...(childrenOf.get(node.parentId) ?? []),
            node.id,
        ]);
    }
    const result: string[] = [];
    const queue = [id];
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        result.push(next);
        queue.push(...(childrenOf.get(next) ?? []));
    }
    return result;
}

/** Apakah memindahkan `id` ke bawah `newParentId` membuat lingkaran (parent = dirinya / turunannya)? */
export function wouldCreateCycle(
    nodes: readonly CategoryNode[],
    id: string,
    newParentId: string,
): boolean {
    return subtreeIds(nodes, id).includes(newParentId);
}
