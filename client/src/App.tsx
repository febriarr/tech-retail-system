import { useEffect, useState } from 'react';
import type { CompanyInfoDto, MeDto } from '@shared';
import { Button } from './components/ui/button';
import { api } from './lib/api';

export default function App() {
    const [company, setCompany] = useState<CompanyInfoDto | undefined>();
    const [me, setMe] = useState<MeDto | undefined>();
    const [error, setError] = useState<string | undefined>();

    useEffect(() => {
        api.company().then(setCompany).catch((e: unknown) => setError(String(e)));
        // 401 bila belum login: normal, dashboard akan menampilkan layar login
        api.me().then(setMe).catch(() => setMe(undefined));
    }, []);

    return (
        <main>
            <h1>{company?.name ?? 'Tech Commerce'}</h1>
            {error && <p>API tidak terjangkau: {error}</p>}
            {company && company.name === null && <p>Instalasi belum di-bootstrap (jalankan pnpm db:bootstrap di server).</p>}
            {me && (
                <ul>
                    {me.outlets.map((o) => (
                        <li key={o.id}>{o.name}</li>
                    ))}
                </ul>
            )}
            <Button>Testing</Button>
        </main>
    );
}
