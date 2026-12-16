"use client";

import { useEffect } from "react";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-xl flex-1 items-center justify-center px-4 py-20">
      <Card className="w-full text-center">
        <CardHeader>
          <CardTitle>Bir şeyler ters gitti</CardTitle>
          <CardDescription>
            Sayfa yüklenirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.
          </CardDescription>
        </CardHeader>
        <div className="mt-4 flex justify-center">
          <Button onClick={reset}>Tekrar Dene</Button>
        </div>
      </Card>
    </div>
  );
}
