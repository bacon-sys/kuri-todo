package tw.bacon.kuritodo;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** 背景同步。 */
public class SyncJob extends JobService {
    @Override public boolean onStartJob(JobParameters p) { Sync.now(this, e -> jobFinished(p, !e.isEmpty() && !"off".equals(e) && p.getJobId() == 2)); return true; }
    @Override public boolean onStopJob(JobParameters p) { return true; }
}
