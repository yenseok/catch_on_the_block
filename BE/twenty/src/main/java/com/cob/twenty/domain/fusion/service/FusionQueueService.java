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
        jobStatus.setUserId(userId);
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

    public String submitFusionJobFromImages(String imageData1, String imageData2, Long userId) {
        String jobId = UUID.randomUUID().toString();
        long currentTime = System.currentTimeMillis();

        FusionJobRequest jobRequest = new FusionJobRequest();
        jobRequest.setJobId(jobId);
        jobRequest.setImageData1(imageData1);
        jobRequest.setImageData2(imageData2);
        jobRequest.setRequestType("IMAGE_BASED");
        jobRequest.setUserId(userId);

        FusionJobStatus jobStatus = new FusionJobStatus();
        jobStatus.setJobId(jobId);
        jobStatus.setStatus("PENDING");
        jobStatus.setUserId(userId);
        jobStatus.setCreatedAt(currentTime);
        jobStatus.setUpdatedAt(currentTime);

        jobStatusMap.put(jobId, jobStatus);

        try {
            jobQueue.offer(jobRequest);
            log.info("Image-based fusion job submitted: {}", jobId);
            return jobId;
        } catch (Exception e) {
            log.error("Failed to submit image-based fusion job", e);
            jobStatus.setStatus("FAILED");
            jobStatus.setErrorMessage("Failed to submit job: " + e.getMessage());
            jobStatus.setUpdatedAt(System.currentTimeMillis());
            return jobId;
        }
    }

    public void updateJobStatusWithGlbAndKeypoints(String jobId, String status, String glb1Base64, String glb2Base64,
                                                  String keypoints1Json, String keypoints2Json, String errorMessage) {
        FusionJobStatus jobStatus = jobStatusMap.get(jobId);
        if (jobStatus != null) {
            jobStatus.setStatus(status);
            jobStatus.setGlb1Base64(glb1Base64);
            jobStatus.setGlb2Base64(glb2Base64);
            jobStatus.setKeypoints1Json(keypoints1Json);
            jobStatus.setKeypoints2Json(keypoints2Json);
            jobStatus.setErrorMessage(errorMessage);
            jobStatus.setUpdatedAt(System.currentTimeMillis());
            log.info("Job status updated: {} -> {}", jobId, status);
        }
    }

    public void processKeypointFusion(String jobId, String keypoints1Json, String keypoints2Json) {
        FusionJobStatus jobStatus = jobStatusMap.get(jobId);
        if (jobStatus != null && "WAITING_FOR_KEYPOINTS".equals(jobStatus.getStatus())) {
            FusionJobRequest jobRequest = new FusionJobRequest();
            jobRequest.setJobId(jobId);
            jobRequest.setKeypoints1Json(keypoints1Json);
            jobRequest.setKeypoints2Json(keypoints2Json);
            jobRequest.setRequestType("KEYPOINT_FUSION");
            jobRequest.setUserId(jobStatus.getUserId());

            try {
                jobQueue.offer(jobRequest);
                jobStatus.setStatus("PROCESSING_FUSION");
                jobStatus.setUpdatedAt(System.currentTimeMillis());
                log.info("Keypoint fusion job submitted: {}", jobId);
            } catch (Exception e) {
                log.error("Failed to submit keypoint fusion job", e);
                jobStatus.setStatus("FAILED");
                jobStatus.setErrorMessage("Failed to submit keypoint fusion: " + e.getMessage());
                jobStatus.setUpdatedAt(System.currentTimeMillis());
            }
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

    public void updateGlb1Ready(String jobId, String glb1Base64) {
        FusionJobStatus jobStatus = jobStatusMap.get(jobId);
        if (jobStatus != null) {
            jobStatus.setGlb1Base64(glb1Base64);
            jobStatus.setGlb1Ready(true);
            jobStatus.setStatus("GLB1_READY");
            jobStatus.setUpdatedAt(System.currentTimeMillis());
            log.info("GLB1 ready for job: {}", jobId);
        }
    }

    public void updateGlb2Ready(String jobId, String glb2Base64) {
        FusionJobStatus jobStatus = jobStatusMap.get(jobId);
        if (jobStatus != null) {
            jobStatus.setGlb2Base64(glb2Base64);
            jobStatus.setGlb2Ready(true);

            // 둘 다 준비되면 WAITING_FOR_KEYPOINTS로 변경
            if (jobStatus.isGlb1Ready() && jobStatus.isGlb2Ready()) {
                jobStatus.setStatus("WAITING_FOR_KEYPOINTS");
            } else {
                jobStatus.setStatus("GLB2_READY");
            }

            jobStatus.setUpdatedAt(System.currentTimeMillis());
            log.info("GLB2 ready for job: {}", jobId);
        }
    }
}
