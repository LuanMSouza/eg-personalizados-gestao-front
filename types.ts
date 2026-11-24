export type Produto = {
    id?: string;
    nome: string;
    preco_venda: number;
    preco_custo: number;
    obs?: string | null;
    descricao?: string | null;
}

export type ItemVenda = {
    id: number;
    venda_id: number;
    produto_id?: number | null;
    produto: string; // nome do produto no momento da venda
    quantidade: number;
    valor_unitario: number;
}

export type Venda = {
    id: number;
    status?: string;
    valor_total: number; // Decimal vira number no front
    data_entrega?: string | Date;
    pago?: boolean;
    created_at?: string | Date;
    cliente: string;
    total_itens: number;
    taxa_entrega?: number;
    desconto_valor?: number;
    desconto_porcento?: number;
    contato?: string; // BigInt chega como string para não quebrar o JS
    endereco?: string;
    obs?: string;
    orcamento?: boolean;
    validade?: string | Date;
    venda_itens: ItemVenda[]; // O tipo dos itens da venda
}

export type Imagens = {
    id: number
    produto_id: number | null
    img_url: string
    produtos: {
        nome: string
    }
}