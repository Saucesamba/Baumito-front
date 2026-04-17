'use client';

import { useParams } from 'next/navigation';
import AdEditorForm from '@/components/AdEditorForm';

export default function EditAdPage() {
    const params = useParams<{ id: string }>();

    return <AdEditorForm mode="edit" adId={params.id} />;
}
