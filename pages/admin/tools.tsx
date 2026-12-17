/* eslint-disable react-refresh/only-export-components */

import type { GetServerSideProps, NextApiRequest } from "next";

import AdminToolsPage from "@/containers/admin/AdminToolsPage";
import { requireAdminPage } from "@/server/auth/guards";
import { getSessionFromRequest } from "@/server/auth/session";
import { assertRequiredEnv } from "@/server/env";

export const getServerSideProps: GetServerSideProps = async (context) => {
  try {
    assertRequiredEnv();
  } catch {
    return { redirect: { destination: "/", permanent: false } };
  }

  const deniedResult = await requireAdminPage(context);
  if (deniedResult) {
    return deniedResult;
  }

  // The page greys out the controls that would act on the signed-in admin's own account.
  const session = await getSessionFromRequest(context.req as NextApiRequest);
  return { props: { currentUsername: session?.user.username ?? "" } };
};

export default AdminToolsPage;
