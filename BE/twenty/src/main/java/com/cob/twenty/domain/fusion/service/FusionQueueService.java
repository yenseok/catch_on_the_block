package com.cob.twenty.domain.fusion.service;

import com.cob.twenty.domain.fusion.dto.FusionJobRequest;
import com.cob.twenty.domain.fusion.dto.FusionJobStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.UUID;

@Slf4j
@Service
public class FusionQueueService {

    private final BlockingQueue<FusionJobRequest> jobQueue = new LinkedBlockingQueue<>();
    private final ConcurrentHashMap<String, FusionJobStatus> jobStatusMap = new ConcurrentHashMap<>();

    public String submitFusionJob(Long animalId1, Long animalId2, Long userId) {
        String jobId = UUID.randomUUID().toString();
        long currentTime = System.currentTimeMillis();

        FusionJobRequest jobRequest = new FusionJobRequest();
        jobRequest.setJobId(jobId);
        jobRequest.setAnimalId1(animalId1);
        jobRequest.setAnimalId2(animalId2);
        jobRequest.setRequestType("ID_BASED");
        jobRequest.setUserId(userId);

        FusionJobStatus jobStatus = new FusionJobStatus();
        jobStatus.setJobId(jobId);
        jobStatus.setStatus("PENDING");
        jobStatus.setCreatedAt(currentTime);
        jobStatus.setUpdatedAt(currentTime);

        jobStatusMap.put(jobId, jobStatus);

        try {
            jobQueue.offer(jobRequest);
            log.info("Fusion job submitted: {}", jobId);
            return jobId;
        } catch (Exception e) {
            log.error("Failed to submit fusion job", e);
            jobStatus.setStatus("FAILED");
            jobStatus.setErrorMessage("Failed to submit job: " + e.getMessage());
            jobStatus.setUpdatedAt(System.currentTimeMillis());
            return jobId;
        }
    }

    public String submitFusionJobFromUpload(String glbData1, String glbData2, String keypoints1Json, String keypoints2Json, Long userId) {
        String jobId = UUID.randomUUID().toString();
        long currentTime = System.currentTimeMillis();

        FusionJobRequest jobRequest = new FusionJobRequest();
        jobRequest.setJobId(jobId);
        jobRequest.setGlbData1(glbData1);
        jobRequest.setGlbData2(glbData2);
        jobRequest.setKeypoints1Json(keypoints1Json);
        jobRequest.setKeypoints2Json(keypoints2Json);
        jobRequest.setRequestType("UPLOAD_BASED");
        jobRequest.setUserId(userId);

        FusionJobStatus jobStatus = new FusionJobStatus();
        jobStatus.setJobId(jobId);
        jobStatus.setStatus("PENDING");
        jobStatus.setCreatedAt(currentTime);
        jobStatus.setUpdatedAt(currentTime);

        jobStatusMap.put(jobId, jobStatus);

        try {
            jobQueue.offer(jobRequest);
            log.info("Upload-based fusion job submitted: {}", jobId);
            return jobId;
        } catch (Exception e) {
            log.error("Failed to submit upload-based fusion job", e);
            jobStatus.setStatus("FAILED");
            jobStatus.setErrorMessage("Failed to submit job: " + e.getMessage());
            jobStatus.setUpdatedAt(System.currentTimeMillis());
            return jobId;
        }
    }

    public FusionJobRequest takeJob() throws InterruptedException {
        return jobQueue.take(); // Blocking call
    }

    public FusionJobStatus getJobStatus(String jobId) {
        return jobStatusMap.get(jobId);
    }

    public void updateJobStatus(String jobId, String status, String result, Long resultAnimalId, String errorMessage) {
        FusionJobStatus jobStatus = jobStatusMap.get(jobId);
        if (jobStatus != null) {
            jobStatus.setStatus(status);
            jobStatus.setResult(result);
            jobStatus.setResultAnimalId(resultAnimalId);
            jobStatus.setErrorMessage(errorMessage);
            jobStatus.setUpdatedAt(System.currentTimeMillis());
            log.info("Job status updated: {} -> {}", jobId, status);
        }
    }
}