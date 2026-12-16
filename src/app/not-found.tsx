import Link from "next/link";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-1 items-center justify-center px-4 py-20">
      <Card className="w-full text-center">
        <CardHeader>
          <CardTitle>404 — Sayfa Bulunamadı</CardTitle>
          <CardDescription>
            Aradığınız sayfa taşınmış veya hiç var olmamış olabilir.
          </CardDescription>
        </CardHeader>
        <div className="mt-4 flex justify-center">
          <Link href="/">
            <Button>Ana Sayfaya Dön</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
