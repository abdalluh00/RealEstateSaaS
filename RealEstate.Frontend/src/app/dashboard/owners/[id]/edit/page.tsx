import EditOwnerClient from './EditOwnerClient'

export const instant = false

interface PageProps {
    params: Promise<{
        id: string
    }>
}

export default async function EditOwnerPage({ params }: PageProps) {
    const { id } = await params

    return <EditOwnerClient id={id} />
}